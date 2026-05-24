import { Schema, model, Document, Types } from "mongoose";
import { StockMovementType, StockMovementTypeValue } from "../constants/stock";
import { applyBaseSchemaOptions } from "./BaseModel";

export interface StockMovementDocument extends Document {
  product: Types.ObjectId;
  movementType: StockMovementTypeValue;
  quantity: number;
  previousStock: number;
  newStock: number;
  referenceType: string;
  referenceId: Types.ObjectId;
  notes?: string;
  createdBy?: Types.ObjectId;
}

const stockMovementSchema = new Schema<StockMovementDocument>({
  product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
  movementType: { type: String, enum: Object.values(StockMovementType), required: true },
  quantity: { type: Number, required: true, min: 1 },
  previousStock: { type: Number, required: true },
  newStock: { type: Number, required: true },
  referenceType: { type: String, required: true },
  referenceId: { type: Schema.Types.ObjectId, required: true },
  notes: { type: String, trim: true },
  createdBy: { type: Schema.Types.ObjectId, ref: "User" },
});

stockMovementSchema.index({ product: 1, createdAt: -1 });
applyBaseSchemaOptions(stockMovementSchema);

export const StockMovement = model<StockMovementDocument>(
  "StockMovement",
  stockMovementSchema
);
