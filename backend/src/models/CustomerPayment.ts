import { Document, Schema, Types, model } from "mongoose";
import { applyBaseSchemaOptions } from "./BaseModel";

export interface CustomerPaymentDocument extends Document {
  customer: Types.ObjectId;
  amount: number;
  paymentMethod: "Cash" | "UPI" | "Credit" | string;
  paymentDate: Date;
  reference?: string;
  notes?: string;
  createdBy: Types.ObjectId;
}

const customerPaymentSchema = new Schema<CustomerPaymentDocument>({
  customer: { type: Schema.Types.ObjectId, ref: "Customer", required: true },
  amount: { type: Number, required: true, min: 0 },
  paymentMethod: { type: String, required: true, trim: true },
  paymentDate: { type: Date, required: true, default: Date.now },
  reference: { type: String, trim: true },
  notes: { type: String, trim: true },
  createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
});

customerPaymentSchema.index({ customer: 1, paymentDate: -1 });
applyBaseSchemaOptions(customerPaymentSchema);

export const CustomerPayment = model<CustomerPaymentDocument>(
  "CustomerPayment",
  customerPaymentSchema
);
