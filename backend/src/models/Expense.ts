import { Schema, model, Document } from "mongoose";
import { applyBaseSchemaOptions } from "./BaseModel";

export interface ExpenseDocument extends Document {
  title: string;
  category?: string;
  amount: number;
  date: Date;
  notes?: string;
}

const expenseSchema = new Schema<ExpenseDocument>({
  title: { type: String, required: true, trim: true },
  category: { type: String, trim: true },
  amount: { type: Number, required: true, min: 0 },
  date: { type: Date, required: true },
  notes: { type: String, trim: true },
});

expenseSchema.index({ date: -1 });
applyBaseSchemaOptions(expenseSchema);

export const Expense = model<ExpenseDocument>("Expense", expenseSchema);
