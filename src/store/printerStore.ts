import { create } from 'zustand';
import printerService, { BluetoothDevice } from '../services/printerService';

interface PrinterState {
  scannedDevices: BluetoothDevice[];
  connectedPrinter: BluetoothDevice | null;
  isScanning: boolean;
  isConnecting: boolean;
  preferredPrinter: BluetoothDevice | null;
  
  // Actions
  scanDevices: () => Promise<void>;
  connectPrinter: (device: BluetoothDevice) => Promise<boolean>;
  disconnectPrinter: () => Promise<void>;
  loadPreferredAndReconnect: () => Promise<void>;
}

export const usePrinterStore = create<PrinterState>((set, get) => ({
  scannedDevices: [],
  connectedPrinter: null,
  isScanning: false,
  isConnecting: false,
  preferredPrinter: null,

  scanDevices: async () => {
    set({ isScanning: true, scannedDevices: [] });
    try {
      const devices = await printerService.scanDevices();
      set({ scannedDevices: devices });
    } catch (e) {
      console.error('Scan failed:', e);
    } finally {
      set({ isScanning: false });
    }
  },

  connectPrinter: async (device: BluetoothDevice) => {
    set({ isConnecting: true });
    try {
      const success = await printerService.connect(device);
      if (success) {
        set({
          connectedPrinter: device,
          preferredPrinter: device,
        });
        return true;
      }
      return false;
    } catch (e) {
      console.error('Connection failed:', e);
      return false;
    } finally {
      set({ isConnecting: false });
    }
  },

  disconnectPrinter: async () => {
    try {
      await printerService.disconnect();
      set({ connectedPrinter: null });
    } catch (e) {
      console.error('Disconnect failed:', e);
    }
  },

  loadPreferredAndReconnect: async () => {
    try {
      const savedStr = await printerService.getPreferredPrinter();
      if (savedStr) {
        const savedDevice: BluetoothDevice = JSON.parse(savedStr);
        set({ preferredPrinter: savedDevice, isConnecting: true });
        
        // Auto reconnect simulated
        const success = await printerService.connect(savedDevice);
        if (success) {
          set({ connectedPrinter: savedDevice });
        }
      }
    } catch (e) {
      console.error('Auto reconnect failed:', e);
    } finally {
      set({ isConnecting: false });
    }
  },
}));
