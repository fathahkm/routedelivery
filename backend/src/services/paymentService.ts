import { Types } from "mongoose";
import { CustomerLedgerTransactionType, SupplierLedgerTransactionType } from "../constants/ledger";
import { withTransaction } from "../database/transaction";
import { CustomerLedgerRepository } from "../repositories/CustomerLedgerRepository";
import { CustomerRepository } from "../repositories/CustomerRepository";
import { CustomerPaymentRepository } from "../repositories/CustomerPaymentRepository";
import { SupplierLedgerRepository } from "../repositories/SupplierLedgerRepository";
import { SupplierPaymentRepository } from "../repositories/SupplierPaymentRepository";
import { SupplierRepository } from "../repositories/SupplierRepository";
import { ApiError } from "../utils/ApiError";

export class PaymentService {
  private customers = new CustomerRepository();
  private suppliers = new SupplierRepository();
  private customerLedger = new CustomerLedgerRepository();
  private customerPayments = new CustomerPaymentRepository();
  private supplierLedger = new SupplierLedgerRepository();
  private supplierPayments = new SupplierPaymentRepository();

  collectCustomerPayment(payload: {
    customerId: string;
    amount: number;
    paymentMethod: string;
    paymentDate?: string;
    reference?: string;
    notes?: string;
    createdBy: string;
  }) {
    return withTransaction(async (session) => {
      if (payload.reference) {
        const existing = await this.customerPayments.findOne({ reference: payload.reference }, session);
        if (existing) {
          return existing;
        }
      }

      const customer = await this.customers.findById(payload.customerId, session);
      if (!customer) {
        throw new ApiError(404, "Customer not found");
      }

      const newDue = customer.currentDue - payload.amount;
      if (newDue < 0) {
        throw new ApiError(400, "Payment exceeds due amount");
      }

      customer.currentDue = newDue;
      await customer.save({ session });

      // Create standard customer payment log
      const payment = await this.customerPayments.create(
        {
          customer: customer.id,
          amount: payload.amount,
          paymentMethod: payload.paymentMethod,
          paymentDate: payload.paymentDate ? new Date(payload.paymentDate) : new Date(),
          reference: payload.reference,
          notes: payload.notes,
          createdBy: new Types.ObjectId(payload.createdBy) as any,
        },
        session
      );

      // Create ledger entry
      await this.customerLedger.create(
        {
          customer: customer.id,
          transactionType: CustomerLedgerTransactionType.PAYMENT,
          referenceType: "PAYMENT",
          referenceId: payment.id,
          debit: 0,
          credit: payload.amount,
          balance: customer.currentDue,
          notes: payload.notes,
          createdBy: new Types.ObjectId(payload.createdBy) as any,
        },
        session
      );

      return payment;
    });
  }

  getCustomerPaymentHistory(customerId?: string) {
    const filter = customerId ? { customer: customerId } : {};
    return this.customerPayments.find(filter).sort({ paymentDate: -1 }) as any;
  }

  getSupplierPaymentHistory(supplierId: string, limit = 50) {
    return this.supplierPayments
      .find({ supplier: supplierId })
      .sort({ paymentDate: -1 })
      .limit(limit) as any;
  }

  paySupplier(payload: {
    supplierId: string;
    amount: number;
    referenceId: string;
    paymentDate?: string;
    reference?: string;
    notes?: string;
  }) {
    return withTransaction(async (session) => {
      const referenceKey = payload.reference ?? payload.referenceId;
      if (referenceKey) {
        const existing = await this.supplierPayments.findOne({ reference: referenceKey }, session);
        if (existing) {
          return existing;
        }
      }

      const supplier = await this.suppliers.findById(payload.supplierId, session);
      if (!supplier) {
        throw new ApiError(404, "Supplier not found");
      }

      const newPending = supplier.totalPending - payload.amount;
      if (newPending < 0) {
        throw new ApiError(400, "Payment exceeds pending amount");
      }

      supplier.totalPending = newPending;
      await supplier.save({ session });

      const payment = await this.supplierPayments.create(
        {
          supplier: supplier.id,
          amount: payload.amount,
          paymentDate: payload.paymentDate ? new Date(payload.paymentDate) : new Date(),
          reference: payload.reference ?? payload.referenceId,
          notes: payload.notes,
        },
        session
      );

      await this.supplierLedger.create(
        {
          supplier: supplier.id,
          transactionType: SupplierLedgerTransactionType.PAYMENT,
          referenceType: "PAYMENT",
          referenceId: payment.id,
          debit: 0,
          credit: payload.amount,
          balance: supplier.totalPending,
          notes: payload.notes,
        },
        session
      );

      return payment;
    });
  }
}
