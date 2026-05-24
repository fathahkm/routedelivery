import { Schema, model, Document, Types } from "mongoose";
import { applyBaseSchemaOptions } from "./BaseModel";

export interface ProductDocument extends Document {
  name: string;
  sku: string;
  category?: string;
  unit?: string;
  purchasePrice: number;
  sellingPrice: number;
  currentStock: number;
  lowStockThreshold: number;
  isActive: boolean;
}

const productSchema = new Schema<ProductDocument>({
  name: { type: String, required: true, trim: true },
  sku: { type: String, required: true, trim: true, unique: true },
  category: { type: String, trim: true },
  unit: { type: String, trim: true },
  purchasePrice: { type: Number, required: true, min: 0 },
  sellingPrice: { type: Number, required: true, min: 0 },
  currentStock: { type: Number, required: true, min: 0 },
  lowStockThreshold: { type: Number, required: true, min: 0 },
  isActive: { type: Boolean, default: true },
});

productSchema.index({ sku: 1 });
productSchema.index({ name: 1 });
productSchema.index({ category: 1 });
productSchema.index({ isActive: 1 });
applyBaseSchemaOptions(productSchema);

export const Product = model<ProductDocument>("Product", productSchema);
