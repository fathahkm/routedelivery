import { Types } from "mongoose";
import { SupplierLedgerTransactionType } from "../constants/ledger";
import { PaymentStatus } from "../constants/paymentStatus";
import { StockMovementType } from "../constants/stock";
import { withTransaction } from "../database/transaction";
import { Purchase } from "../models/Purchase";
import { PurchaseRepository } from "../repositories/PurchaseRepository";
import { SupplierLedgerRepository } from "../repositories/SupplierLedgerRepository";
import { SupplierRepository } from "../repositories/SupplierRepository";
import { ApiError } from "../utils/ApiError";
import { StockService } from "./stockService";

export type PurchaseItemInput = {
  product: string;
  quantity: number;
  purchasePrice: number;
};

export class PurchaseService {
  private purchases = new PurchaseRepository();
  private suppliers = new SupplierRepository();
  private supplierLedger = new SupplierLedgerRepository();
  private stock = new StockService();

  async createPurchase(payload: {
    supplier: string;
    items: PurchaseItemInput[];
    paidAmount: number;
    invoiceNumber?: string;
    notes?: string;
  }) {
    return withTransaction(async (session) => {
      if (payload.invoiceNumber) {
        const existing = await this.purchases.findOne({ invoiceNumber: payload.invoiceNumber }, session);
        if (existing) {
          return existing;
        }
      }

      const supplier = await this.suppliers.findById(payload.supplier, session);
      if (!supplier) {
        throw new ApiError(404, "Supplier not found");
      }

      const items = payload.items.map((item) => ({
        product: new Types.ObjectId(item.product),
        quantity: item.quantity,
        purchasePrice: item.purchasePrice,
        subtotal: item.quantity * item.purchasePrice,
      }));

      const totalAmount = items.reduce((sum, item) => sum + item.subtotal, 0);
      const paidAmount = payload.paidAmount ?? 0;
      const dueAmount = totalAmount - paidAmount;

      if (dueAmount < 0) {
        throw new ApiError(400, "Paid amount exceeds total");
      }

      const paymentStatus =
        dueAmount === 0
          ? PaymentStatus.PAID
          : paidAmount > 0
            ? PaymentStatus.PARTIAL
            : PaymentStatus.DUE;

      const purchase = await this.purchases.create(
        {
          supplier: new Types.ObjectId(payload.supplier),
          items,
          totalAmount,
          paidAmount,
          dueAmount,
          paymentStatus,
          invoiceNumber: payload.invoiceNumber,
          notes: payload.notes,
        },
        session
      );

      supplier.totalPending += dueAmount;
      await supplier.save({ session });

      await this.supplierLedger.create(
        {
          supplier: supplier.id,
          transactionType: SupplierLedgerTransactionType.PURCHASE,
          referenceType: "PURCHASE",
          referenceId: purchase.id,
          debit: totalAmount,
          credit: paidAmount,
          balance: supplier.totalPending,
        },
        session
      );

      for (const item of items) {
        await this.stock.adjustStock({
          productId: item.product.toString(),
          quantity: item.quantity,
          movementType: StockMovementType.PURCHASE,
          referenceType: "PURCHASE",
          referenceId: purchase.id,
          session,
        });
      }

      return purchase;
    });
  }

  listPurchases(filters: { supplierId?: string; status?: string }) {
    const query: Record<string, unknown> = {};
    if (filters.supplierId) {
      query.supplier = filters.supplierId;
    }
    if (filters.status) {
      query.paymentStatus = filters.status;
    }

    return Purchase.find(query)
      .sort({ createdAt: -1 })
      .populate("supplier", "name phone")
      .select(
        "supplier totalAmount paidAmount dueAmount paymentStatus invoiceNumber createdAt"
      );
  }

  async getPurchaseById(purchaseId: string) {
    const purchase = await Purchase.findById(purchaseId)
      .populate("supplier", "name phone address")
      .populate("items.product", "name sku unit purchasePrice sellingPrice currentStock");

    if (!purchase) {
      throw new ApiError(404, "Purchase not found");
    }

    return purchase;
  }

  async getPurchasesForProduct(productId: string, limit = 5) {
    const purchases = await Purchase.find({ "items.product": productId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate("supplier", "name phone")
      .populate("items.product", "name sku unit purchasePrice sellingPrice currentStock");

    const productIdStr = productId.toString();

    return purchases
      .map((purchase) => {
        const matchedItem = purchase.items.find((item) => {
          const itemProduct = item.product as any;
          const itemId =
            typeof itemProduct === "string"
              ? itemProduct
              : itemProduct?._id?.toString?.() ??
                itemProduct?.id ??
                itemProduct?.toString?.();

          return itemId === productIdStr;
        });

        if (!matchedItem) {
          return null;
        }

        return {
          id: purchase.id,
          supplier: purchase.supplier,
          quantity: matchedItem.quantity,
          purchasePrice: matchedItem.purchasePrice,
          subtotal: matchedItem.subtotal,
          totalAmount: purchase.totalAmount,
          createdAt: purchase.get("createdAt") as Date,
        };
      })
      .filter((purchase): purchase is NonNullable<typeof purchase> => Boolean(purchase));
  }
}
