import { Schema } from "mongoose";

export const applyBaseSchemaOptions = (schema: Schema) => {
  schema.set("timestamps", true);
  schema.set("toJSON", {
    transform: (_doc, ret) => {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    },
  });
};
