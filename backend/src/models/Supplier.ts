import { Schema, model, Document } from "mongoose";
import { applyBaseSchemaOptions } from "./BaseModel";

export interface SupplierDocument extends Document {
  name: string;
  phone: string;
  address?: string;
  totalPending: number;
  notes?: string;
}

const supplierSchema = new Schema<SupplierDocument>({
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  address: { type: String, trim: true },
  totalPending: { type: Number, required: true, min: 0, default: 0 },
  notes: { type: String, trim: true },
});

supplierSchema.index({ phone: 1 });
applyBaseSchemaOptions(supplierSchema);

export const Supplier = model<SupplierDocument>("Supplier", supplierSchema);
