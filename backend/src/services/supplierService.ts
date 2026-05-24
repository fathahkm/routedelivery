import { Types } from "mongoose";
import { Purchase } from "../models/Purchase";
import { SupplierLedger } from "../models/SupplierLedger";
import { SupplierPayment } from "../models/SupplierPayment";
import { SupplierRepository } from "../repositories/SupplierRepository";
import { ApiError } from "../utils/ApiError";

export class SupplierService {
  private suppliers = new SupplierRepository();

  create(payload: {
    name: string;
    phone: string;
    address?: string;
    notes?: string;
    openingBalance?: number;
  }) {
    const { openingBalance, ...supplierPayload } = payload;
    return this.suppliers.create({
      ...supplierPayload,
      totalPending: openingBalance ?? 0,
    });
  }

  list() {
    return this.suppliers.find({});
  }

  async update(
    supplierId: string,
    payload: { name?: string; phone?: string; address?: string; notes?: string; openingBalance?: number }
  ) {
    const updatePayload: any = { ...payload };
    if (payload.openingBalance !== undefined) {
      updatePayload.totalPending = payload.openingBalance;
      delete updatePayload.openingBalance;
    }

    const supplier = await this.suppliers.updateById(supplierId, updatePayload);
    if (!supplier) {
      throw new ApiError(404, "Supplier not found");
    }
    return supplier;
  }

  async getDetails(supplierId: string) {
    const supplier = await this.suppliers.findById(supplierId);
    if (!supplier) {
      throw new ApiError(404, "Supplier not found");
    }

    const supplierObjectId = new Types.ObjectId(supplierId);
    const [recentPurchases, recentPayments, ledgerSummary] = await Promise.all([
      Purchase.find({ supplier: supplierId })
        .sort({ createdAt: -1 })
        .limit(5)
        .select("totalAmount paidAmount dueAmount paymentStatus invoiceNumber createdAt"),
      SupplierPayment.find({ supplier: supplierId })
        .sort({ paymentDate: -1 })
        .limit(5)
        .select("amount paymentDate reference notes"),
      SupplierLedger.aggregate([
        { $match: { supplier: supplierObjectId } },
        { $sort: { createdAt: 1 } },
        {
          $group: {
            _id: "$supplier",
            totalDebit: { $sum: "$debit" },
            totalCredit: { $sum: "$credit" },
            lastBalance: { $last: "$balance" },
          },
        },
      ]),
    ]);

    const summary = ledgerSummary[0] ?? {
      totalDebit: 0,
      totalCredit: 0,
      lastBalance: supplier.totalPending,
    };

    return {
      supplier,
      ledgerSummary: summary,
      recentPurchases,
      recentPayments,
    };
  }

  async getLedger(supplierId: string, limit = 50) {
    const supplier = await this.suppliers.findById(supplierId);
    if (!supplier) {
      throw new ApiError(404, "Supplier not found");
    }

    return SupplierLedger.find({ supplier: supplierId })
      .sort({ createdAt: -1 })
      .limit(limit);
  }

  async getPurchases(supplierId: string, limit = 20) {
    const supplier = await this.suppliers.findById(supplierId);
    if (!supplier) {
      throw new ApiError(404, "Supplier not found");
    }

    return Purchase.find({ supplier: supplierId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .select("totalAmount paidAmount dueAmount paymentStatus invoiceNumber createdAt");
  }
}
