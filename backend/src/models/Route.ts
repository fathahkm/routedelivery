import { Schema, model, Document } from "mongoose";
import { applyBaseSchemaOptions } from "./BaseModel";

export interface RouteDocument extends Document {
  name: string;
  description?: string;
  isActive: boolean;
}

const routeSchema = new Schema<RouteDocument>({
  name: { type: String, required: true, trim: true, unique: true },
  description: { type: String, trim: true },
  isActive: { type: Boolean, default: true },
});

applyBaseSchemaOptions(routeSchema);

export const Route = model<RouteDocument>("Route", routeSchema);
