import { Schema, model, Document } from "mongoose";
import { Roles, Role } from "../constants/roles";
import { applyBaseSchemaOptions } from "./BaseModel";

export interface UserDocument extends Document {
  name: string;
  phone: string;
  email: string;
  password: string;
  role: Role;
  isActive: boolean;
}

const userSchema = new Schema<UserDocument>({
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true, unique: true },
  email: { type: String, required: true, trim: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: Object.values(Roles), default: Roles.STAFF },
  isActive: { type: Boolean, default: true },
});

userSchema.index({ phone: 1 });
userSchema.index({ email: 1 });
applyBaseSchemaOptions(userSchema);

export const User = model<UserDocument>("User", userSchema);
