import { Schema, model, Document, Types } from "mongoose";
import { PaymentStatus, PaymentStatusType } from "../constants/paymentStatus";
import { applyBaseSchemaOptions } from "./BaseModel";

export interface BillItem {
  product: Types.ObjectId;
  quantity: number;
  sellingPrice: number;
  subtotal: number;
}

export interface BillDocument extends Document {
  billNumber: string;
  customer: Types.ObjectId;
  route?: Types.ObjectId;
  items: BillItem[];
  subtotal: number;
  discount: number;
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  paymentStatus: PaymentStatusType;
  createdBy: Types.ObjectId;
  notes?: string;
}

const billItemSchema = new Schema<BillItem>(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    quantity: { type: Number, required: true, min: 1 },
    sellingPrice: { type: Number, required: true, min: 0 },
    subtotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const billSchema = new Schema<BillDocument>({
  billNumber: { type: String, required: true, unique: true, trim: true },
  customer: { type: Schema.Types.ObjectId, ref: "Customer", required: true },
  route: { type: Schema.Types.ObjectId, ref: "Route" },
  items: { type: [billItemSchema], required: true },
  subtotal: { type: Number, required: true, min: 0 },
  discount: { type: Number, required: true, min: 0, default: 0 },
  totalAmount: { type: Number, required: true, min: 0 },
  paidAmount: { type: Number, required: true, min: 0 },
  dueAmount: { type: Number, required: true, min: 0 },
  paymentStatus: { type: String, enum: Object.values(PaymentStatus), required: true },
  createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  notes: { type: String, trim: true },
});

billSchema.index({ customer: 1, createdAt: -1 });
applyBaseSchemaOptions(billSchema);

export const Bill = model<BillDocument>("Bill", billSchema);
