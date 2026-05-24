import { PaymentStatus } from "../constants/paymentStatus";
import { CustomerLedgerTransactionType } from "../constants/ledger";
import { StockMovementType } from "../constants/stock";
import { BillRepository } from "../repositories/BillRepository";
import { CustomerRepository } from "../repositories/CustomerRepository";
import { CustomerLedgerRepository } from "../repositories/CustomerLedgerRepository";
import { ProductRepository } from "../repositories/ProductRepository";
import { ApiError } from "../utils/ApiError";
import { withTransaction } from "../database/transaction";
import { StockService } from "./stockService";

export type BillItemInput = {
  product: string;
  quantity: number;
  sellingPrice: number;
};

export class BillService {
  private bills = new BillRepository();
  private customers = new CustomerRepository();
  private ledger = new CustomerLedgerRepository();
  private products = new ProductRepository();
  private stock = new StockService();

  // Generate next sequential, readable invoice number: BILL-YYYY-NNNN
  async generateNextBillNumber(): Promise<string> {
    const year = new Date().getFullYear();
    const prefix = `BILL-${year}-`;

    // Find the latest bill matching this year's prefix
    const latestBill = await this.bills
      .findOne({ billNumber: new RegExp(`^${prefix}`) })
      .sort({ createdAt: -1 }) as any;

    let nextSeq = 1;
    if (latestBill) {
      const parts = latestBill.billNumber.split("-");
      const seqStr = parts[parts.length - 1];
      const lastSeq = parseInt(seqStr, 10);
      if (!isNaN(lastSeq)) {
        nextSeq = lastSeq + 1;
      }
    }

    const paddedSeq = String(nextSeq).padStart(4, "0");
    return `${prefix}${paddedSeq}`;
  }

  // Create transaction-safe invoice
  async createBill(payload: {
    billNumber?: string;
    customer: string;
    items: BillItemInput[];
    discount: number;
    paidAmount: number;
    createdBy: string;
    notes?: string;
  }) {
    return withTransaction(async (session) => {
      // Idempotency: check if a bill with this billNumber already exists
      if (payload.billNumber) {
        const existing = await this.bills.findOne({ billNumber: payload.billNumber }, session);
        if (existing) {
          return existing;
        }
      }

      // 1. Resolve & validate customer
      const customer = await this.customers.findById(payload.customer, session);
      if (!customer) {
        throw new ApiError(404, "Customer not found");
      }
      if (!customer.isActive) {
        throw new ApiError(400, "Billed customer account is deactivated");
      }

      // 2. Pre-validate stock availability for all items to guarantee atomic safety
      for (const item of payload.items) {
        const product = await this.products.findById(item.product, session);
        if (!product) {
          throw new ApiError(404, `Product not found: ID ${item.product}`);
        }
        if (!product.isActive) {
          throw new ApiError(400, `Product is deactivated: ${product.name}`);
        }
        if (product.currentStock < item.quantity) {
          throw new ApiError(
            400,
            `Insufficient stock for ${product.name}. Billed: ${item.quantity}, Available: ${product.currentStock}`
          );
        }
      }

      // 3. Compute invoice totals
      const items = payload.items.map((item) => ({
        ...item,
        subtotal: item.quantity * item.sellingPrice,
      }));

      const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0);
      const discount = payload.discount ?? 0;
      const totalAmount = subtotal - discount;
      const paidAmount = payload.paidAmount ?? 0;
      const dueAmount = totalAmount - paidAmount;

      if (totalAmount < 0) {
        throw new ApiError(400, "Discount cannot exceed subtotal");
      }
      if (dueAmount < 0) {
        throw new ApiError(400, "Paid amount cannot exceed total billed amount");
      }

      // Validate credit limits
      if (customer.creditLimit > 0 && customer.currentDue + dueAmount > customer.creditLimit) {
        throw new ApiError(
          400,
          `Billed dues will exceed approved credit limit of ₹${customer.creditLimit}. Outstanding dues: ₹${customer.currentDue}`
        );
      }

      const paymentStatus =
        dueAmount === 0
          ? PaymentStatus.PAID
          : paidAmount > 0
            ? PaymentStatus.PARTIAL
            : PaymentStatus.DUE;

      // 4. Generate sequential bill number if not explicitly passed
      const resolvedBillNumber = payload.billNumber || (await this.generateNextBillNumber());

      // 5. Create invoice record
      const bill = await this.bills.create(
        {
          billNumber: resolvedBillNumber,
          customer: payload.customer,
          route: customer.route,
          items,
          subtotal,
          discount,
          totalAmount,
          paidAmount,
          dueAmount,
          paymentStatus,
          createdBy: payload.createdBy,
          notes: payload.notes,
        },
        session
      );

      // 6. Update customer balance
      customer.currentDue += dueAmount;
      await customer.save({ session });

      // 7. Log customer credit ledger record
      await this.ledger.create(
        {
          customer: customer.id,
          transactionType: CustomerLedgerTransactionType.BILL,
          referenceType: "BILL",
          referenceId: bill.id,
          debit: totalAmount,
          credit: paidAmount,
          balance: customer.currentDue,
          createdBy: payload.createdBy,
          notes: payload.notes || `Invoice ${resolvedBillNumber}`,
        },
        session
      );

      // 8. Adjust inventory stock & create stock movements
      for (const item of items) {
        await this.stock.adjustStock({
          productId: item.product,
          quantity: -item.quantity,
          movementType: StockMovementType.SALE,
          referenceType: "BILL",
          referenceId: bill.id,
          createdBy: payload.createdBy,
          notes: `Delivery invoice ${resolvedBillNumber}`,
          session,
        });
      }

      return bill;
    });
  }

  // Get list of bills with filters
  async getBills(filters: {
    search?: string;
    customer?: string;
    paymentStatus?: string;
    page?: number;
    limit?: number;
  }) {
    const query: any = {};

    if (filters.customer) {
      query.customer = filters.customer;
    }

    if (filters.paymentStatus) {
      query.paymentStatus = filters.paymentStatus;
    }

    if (filters.search) {
      // Find matching customers first
      const matchedCustomers = await this.customers.find({
        name: new RegExp(filters.search, "i"),
      });
      const customerIds = matchedCustomers.map((c) => c.id);

      query.$or = [
        { billNumber: new RegExp(filters.search, "i") },
        { customer: { $in: customerIds } },
      ];
    }

    const limit = filters.limit || 50;
    const page = filters.page || 1;
    const skip = (page - 1) * limit;

    return this.bills
      .find(query)
      .populate("customer")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit) as any;
  }

  // Get detailed invoice with product metadata
  async getBillDetails(id: string) {
    const bill = await this.bills
      .findById(id)
      .populate("customer")
      .populate("route")
      .populate("items.product")
      .populate("createdBy", "name email phone") as any;

    if (!bill) {
      throw new ApiError(404, "Invoice not found");
    }

    return bill;
  }
}
