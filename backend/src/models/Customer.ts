import { Document, Schema, Types, model } from "mongoose";
import { applyBaseSchemaOptions } from "./BaseModel";

export interface CustomerDocument extends Document {
  name: string;
  phone: string;
  address?: string;
  route?: Types.ObjectId;
  openingBalance: number;
  currentDue: number;
  creditLimit: number;
  isActive: boolean;
  notes?: string;
}

const customerSchema = new Schema<CustomerDocument>({
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  address: { type: String, trim: true },
  route: { type: Schema.Types.ObjectId, ref: "Route" },
  openingBalance: { type: Number, required: true, min: 0, default: 0 },
  currentDue: { type: Number, required: true, min: 0, default: 0 },
  creditLimit: { type: Number, required: true, min: 0, default: 0 },
  isActive: { type: Boolean, required: true, default: true },
  notes: { type: String, trim: true },
});

customerSchema.index({ phone: 1 });
customerSchema.index({ route: 1 });
customerSchema.index({ isActive: 1 });
applyBaseSchemaOptions(customerSchema);

export const Customer = model<CustomerDocument>("Customer", customerSchema);
