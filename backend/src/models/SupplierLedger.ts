import { Schema, model, Document, Types } from "mongoose";
import { SupplierLedgerTransactionType, SupplierLedgerTransaction } from "../constants/ledger";
import { applyBaseSchemaOptions } from "./BaseModel";

export interface SupplierLedgerDocument extends Document {
  supplier: Types.ObjectId;
  transactionType: SupplierLedgerTransaction;
  referenceType: string;
  referenceId: Types.ObjectId;
  debit: number;
  credit: number;
  balance: number;
  notes?: string;
}

const supplierLedgerSchema = new Schema<SupplierLedgerDocument>({
  supplier: { type: Schema.Types.ObjectId, ref: "Supplier", required: true },
  transactionType: {
    type: String,
    enum: Object.values(SupplierLedgerTransactionType),
    required: true,
  },
  referenceType: { type: String, required: true },
  referenceId: { type: Schema.Types.ObjectId, required: true },
  debit: { type: Number, required: true, min: 0 },
  credit: { type: Number, required: true, min: 0 },
  balance: { type: Number, required: true },
  notes: { type: String, trim: true },
});

supplierLedgerSchema.index({ supplier: 1, createdAt: -1 });
applyBaseSchemaOptions(supplierLedgerSchema);

export const SupplierLedger = model<SupplierLedgerDocument>(
  "SupplierLedger",
  supplierLedgerSchema
);
