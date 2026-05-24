import { z } from "zod";

export const createCustomerSchema = z.object({
  body: z.object({
    name: z.string().min(1, "Name is required"),
    phone: z.string().min(5, "Phone must be at least 5 characters"),
    address: z.string().optional(),
    route: z.string().optional(),
    openingBalance: z.number().min(0, "Opening balance must be 0 or greater").optional(),
    creditLimit: z.number().min(0, "Credit limit must be 0 or greater").default(0),
    notes: z.string().optional(),
  }),
});

export const updateCustomerSchema = z.object({
  body: z.object({
    name: z.string().min(1, "Name is required").optional(),
    phone: z.string().min(5, "Phone must be at least 5 characters").optional(),
    address: z.string().optional(),
    route: z.string().optional(),
    openingBalance: z.number().min(0, "Opening balance must be 0 or greater").optional(),
    creditLimit: z.number().min(0, "Credit limit must be 0 or greater").optional(),
    notes: z.string().optional(),
    isActive: z.boolean().optional(),
  }),
});
