import { Schema, model, Document, Types } from "mongoose";
import { PaymentStatus, PaymentStatusType } from "../constants/paymentStatus";
import { applyBaseSchemaOptions } from "./BaseModel";

export interface PurchaseItem {
  product: Types.ObjectId;
  quantity: number;
  purchasePrice: number;
  subtotal: number;
}

export interface PurchaseDocument extends Document {
  supplier: Types.ObjectId;
  items: PurchaseItem[];
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  paymentStatus: PaymentStatusType;
  invoiceNumber?: string;
  notes?: string;
}

const purchaseItemSchema = new Schema<PurchaseItem>(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    quantity: { type: Number, required: true, min: 1 },
    purchasePrice: { type: Number, required: true, min: 0 },
    subtotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const purchaseSchema = new Schema<PurchaseDocument>({
  supplier: { type: Schema.Types.ObjectId, ref: "Supplier", required: true },
  items: { type: [purchaseItemSchema], required: true },
  totalAmount: { type: Number, required: true, min: 0 },
  paidAmount: { type: Number, required: true, min: 0 },
  dueAmount: { type: Number, required: true, min: 0 },
  paymentStatus: { type: String, enum: Object.values(PaymentStatus), required: true },
  invoiceNumber: { type: String, trim: true },
  notes: { type: String, trim: true },
});

purchaseSchema.index({ supplier: 1, createdAt: -1 });
applyBaseSchemaOptions(purchaseSchema);

export const Purchase = model<PurchaseDocument>("Purchase", purchaseSchema);
