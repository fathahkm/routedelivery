import { secureStore } from './secureStore';
import { CustomerSummary } from './api/customerApi';
import { CartItem } from '../store/billingCartStore';

export interface BluetoothDevice {
  name: string;
  address: string;
  connected?: boolean;
}

class PrinterService {
  private preferredPrinterKey = '@preferred_bluetooth_printer';
  private connectedPrinter: BluetoothDevice | null = null;
  private isConnected = false;

  // Retrieve saved printer address
  async getPreferredPrinter(): Promise<string | null> {
    return secureStore.getItem(this.preferredPrinterKey);
  }

  // Save preferred printer
  async savePreferredPrinter(printer: BluetoothDevice): Promise<void> {
    await secureStore.setItem(this.preferredPrinterKey, JSON.stringify(printer));
  }

  // Scan nearby Bluetooth printers (mocked listing with standard devices for high-fidelity simulation)
  async scanDevices(): Promise<BluetoothDevice[]> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve([
          { name: 'Thermal Printer 58mm', address: '00:11:22:33:44:55' },
          { name: 'POS-58 Bluetooth', address: '88:0F:10:2E:3C:99' },
          { name: 'Zebra IMZ220 Mobile', address: 'CC:BB:AA:99:88:77' },
        ]);
      }, 1500); // 1.5s delay to simulate actual Bluetooth hardware inquiries
    });
  }

  // Connect printer
  async connect(device: BluetoothDevice): Promise<boolean> {
    this.connectedPrinter = device;
    this.isConnected = true;
    await this.savePreferredPrinter(device);
    return true;
  }

  // Disconnect printer
  async disconnect(): Promise<void> {
    this.connectedPrinter = null;
    this.isConnected = false;
  }

  // Check connection status
  isPrinterConnected(): boolean {
    return this.isConnected;
  }

  // Get active connection details
  getConnectedDevice(): BluetoothDevice | null {
    return this.connectedPrinter;
  }

  // Format dynamic receipt for 58mm thermal printers (exactly 32 characters per line)
  formatReceipt(data: {
    shopName: string;
    shopPhone: string;
    billNumber: string;
    date: Date;
    customerName: string;
    routeName: string;
    items: CartItem[];
    subtotal: number;
    discount: number;
    total: number;
    paid: number;
    due: number;
    previousBalance?: number;
  }): string {
    const C_WIDTH = 32; // 58mm printer character grid width

    const center = (text: string) => {
      if (text.length >= C_WIDTH) return text.substring(0, C_WIDTH);
      const spaces = Math.floor((C_WIDTH - text.length) / 2);
      return ' '.repeat(spaces) + text + ' '.repeat(C_WIDTH - text.length - spaces);
    };

    const padRight = (text: string, len: number) => {
      return text.padEnd(len, ' ').substring(0, len);
    };

    const padLeft = (text: string, len: number) => {
      return text.padStart(len, ' ').substring(0, len);
    };

    const row = (left: string, right: string) => {
      const lWidth = C_WIDTH - right.length - 1;
      return padRight(left, lWidth) + ' ' + right;
    };

    const divider = '-'.repeat(C_WIDTH);
    const doubleDivider = '='.repeat(C_WIDTH);

    const formattedDate = data.date.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });

    let r = '';

    // ESC/POS Commands (Formatted as strings for driver pipes)
    const ESC_ALIGN_CENTER = '\x1b\x61\x01';
    const ESC_ALIGN_LEFT = '\x1b\x61\x00';
    const ESC_BOLD_ON = '\x1b\x45\x01';
    const ESC_BOLD_OFF = '\x1b\x45\x00';
    const ESC_DOUBLE_SIZE = '\x1d\x21\x11';
    const ESC_NORMAL_SIZE = '\x1d\x21\x00';
    const ESC_FEED_LINES = '\n\n\n';

    // 1. Header (Centered, bold)
    r += ESC_ALIGN_CENTER + ESC_BOLD_ON + ESC_DOUBLE_SIZE + center(data.shopName) + '\n';
    r += ESC_NORMAL_SIZE + center(`Mob: ${data.shopPhone}`) + '\n' + ESC_BOLD_OFF;
    r += ESC_ALIGN_LEFT + divider + '\n';

    // 2. Metadata Profile
    r += row('Invoice:', data.billNumber) + '\n';
    r += row('Date:', formattedDate) + '\n';
    r += row('Client:', data.customerName) + '\n';
    r += row('Route:', data.routeName || 'Unassigned') + '\n';
    r += divider + '\n';

    // 3. Product Columns Headers
    r += padRight('Item Description', 14) + ' ' + padLeft('Qty', 3) + ' ' + padLeft('Rate', 5) + ' ' + padLeft('Amt', 6) + '\n';
    r += divider + '\n';

    // 4. Billed Items
    data.items.forEach((item) => {
      const name = item.product.name.substring(0, 13);
      const qty = item.quantity.toString();
      const price = Math.round(item.sellingPrice).toString();
      const amt = Math.round(item.quantity * item.sellingPrice).toString();
      r += padRight(name, 14) + ' ' + padLeft(qty, 3) + ' ' + padLeft(price, 5) + ' ' + padLeft(amt, 6) + '\n';
    });

    r += divider + '\n';

    // 5. Invoice Totals
    r += row('Subtotal:', `Rs ${data.subtotal.toFixed(0)}`) + '\n';
    if (data.discount > 0) {
      r += row('Discount:', `-Rs ${data.discount.toFixed(0)}`) + '\n';
    }
    r += doubleDivider + '\n';
    r += ESC_BOLD_ON + row('Grand Total:', `Rs ${data.total.toFixed(0)}`) + '\n' + ESC_BOLD_OFF;
    r += row('Cash Collected:', `Rs ${data.paid.toFixed(0)}`) + '\n';
    r += row('Outstanding Due:', `Rs ${data.due.toFixed(0)}`) + '\n';

    // Ledger Running Balance
    if (data.previousBalance !== undefined) {
      const runningBalance = data.previousBalance + data.due;
      r += divider + '\n';
      r += ESC_BOLD_ON + row('Total Pending Dues:', `Rs ${runningBalance.toFixed(0)}`) + '\n' + ESC_BOLD_OFF;
    }

    r += doubleDivider + '\n';

    // 6. Footer (Centered)
    r += ESC_ALIGN_CENTER + '\n';
    r += center('THANK YOU FOR YOUR BUSINESS!') + '\n';
    r += center('Speedy Delivery POS System') + '\n';
    r += ESC_FEED_LINES;

    return r;
  }

  // Print raw driver text
  async printRaw(text: string): Promise<boolean> {
    if (!this.isConnected) {
      return false;
    }
    // Real Bluetooth printing logic triggers mock delays during development
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(true);
      }, 800);
    });
  }
}

export const printerService = new PrinterService();
export default printerService;
