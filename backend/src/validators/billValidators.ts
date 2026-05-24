import { z } from "zod";

export const createBillSchema = z.object({
  body: z.object({
    billNumber: z.string().optional(),
    customer: z.string().min(1, "Customer ID is required"),
    items: z
      .array(
        z.object({
          product: z.string().min(1, "Product ID is required"),
          quantity: z.number().min(1, "Quantity must be at least 1"),
          sellingPrice: z.number().min(0, "Selling price cannot be negative"),
        })
      )
      .min(1, "Invoice must contain at least 1 product line"),
    discount: z.number().min(0).default(0),
    paidAmount: z.number().min(0).default(0),
    notes: z.string().optional(),
  }),
});
