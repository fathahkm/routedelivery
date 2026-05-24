import { z } from "zod";

export const createProductSchema = z.object({
  body: z.object({
    name: z.string().min(1, "Product name is required"),
    sku: z.string().min(1, "SKU is required"),
    category: z.string().optional(),
    unit: z.string().optional(),
    purchasePrice: z.number().min(0, "Purchase price must be positive"),
    sellingPrice: z.number().min(0, "Selling price must be positive"),
    currentStock: z.number().min(0, "Current stock must be positive"),
    lowStockThreshold: z.number().min(0, "Low stock threshold must be positive"),
    isActive: z.boolean().optional(),
  }),
});

export const updateProductSchema = z.object({
  body: z.object({
    name: z.string().min(1).optional(),
    sku: z.string().min(1).optional(),
    category: z.string().optional(),
    unit: z.string().optional(),
    purchasePrice: z.number().min(0).optional(),
    sellingPrice: z.number().min(0).optional(),
    lowStockThreshold: z.number().min(0).optional(),
    isActive: z.boolean().optional(),
  }),
});

export const adjustStockSchema = z.object({
  body: z.object({
    quantity: z.number().refine((val) => val !== 0, {
      message: "Quantity cannot be zero",
    }),
    movementType: z.enum(["ADJUSTMENT", "DAMAGE"]),
    notes: z.string().optional(),
  }),
});
