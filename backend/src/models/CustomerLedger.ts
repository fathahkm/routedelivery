import { Schema, model, Document, Types } from "mongoose";
import { CustomerLedgerTransactionType, CustomerLedgerTransaction } from "../constants/ledger";
import { applyBaseSchemaOptions } from "./BaseModel";

export interface CustomerLedgerDocument extends Document {
  customer: Types.ObjectId;
  transactionType: CustomerLedgerTransaction;
  referenceType: string;
  referenceId: Types.ObjectId;
  debit: number;
  credit: number;
  balance: number;
  notes?: string;
  createdBy?: Types.ObjectId;
}

const customerLedgerSchema = new Schema<CustomerLedgerDocument>({
  customer: { type: Schema.Types.ObjectId, ref: "Customer", required: true },
  transactionType: {
    type: String,
    enum: Object.values(CustomerLedgerTransactionType),
    required: true,
  },
  referenceType: { type: String, required: true },
  referenceId: { type: Schema.Types.ObjectId, required: true },
  debit: { type: Number, required: true, min: 0 },
  credit: { type: Number, required: true, min: 0 },
  balance: { type: Number, required: true },
  notes: { type: String, trim: true },
  createdBy: { type: Schema.Types.ObjectId, ref: "User" },
});

customerLedgerSchema.index({ customer: 1, createdAt: -1 });
applyBaseSchemaOptions(customerLedgerSchema);

export const CustomerLedger = model<CustomerLedgerDocument>(
  "CustomerLedger",
  customerLedgerSchema
);
