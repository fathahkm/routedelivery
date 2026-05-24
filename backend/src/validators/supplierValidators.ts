import { z } from "zod";

export const createSupplierSchema = z.object({
  body: z.object({
    name: z.string().min(1),
    phone: z.string().min(5),
    address: z.string().optional(),
    notes: z.string().optional(),
    openingBalance: z.number().min(0).optional(),
  }),
});

export const updateSupplierSchema = z.object({
  params: z.object({
    supplierId: z.string().min(1),
  }),
  body: z.object({
    name: z.string().min(1).optional(),
    phone: z.string().min(5).optional(),
    address: z.string().optional(),
    notes: z.string().optional(),
    openingBalance: z.number().min(0).optional(),
  }),
});

export const supplierIdParamSchema = z.object({
  params: z.object({
    supplierId: z.string().min(1),
  }),
  query: z.object({}).optional(),
});
