import { Document, Schema, Types, model } from "mongoose";
import { applyBaseSchemaOptions } from "./BaseModel";

export interface SupplierPaymentDocument extends Document {
  supplier: Types.ObjectId;
  amount: number;
  paymentDate: Date;
  reference?: string;
  notes?: string;
}

const supplierPaymentSchema = new Schema<SupplierPaymentDocument>({
  supplier: { type: Schema.Types.ObjectId, ref: "Supplier", required: true },
  amount: { type: Number, required: true, min: 0 },
  paymentDate: { type: Date, required: true },
  reference: { type: String, trim: true },
  notes: { type: String, trim: true },
});

supplierPaymentSchema.index({ supplier: 1, paymentDate: -1 });
applyBaseSchemaOptions(supplierPaymentSchema);

export const SupplierPayment = model<SupplierPaymentDocument>(
  "SupplierPayment",
  supplierPaymentSchema
);
