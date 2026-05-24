import { z } from "zod";

export const createPurchaseSchema = z.object({
  body: z.object({
    supplier: z.string().min(1),
    items: z
      .array(
        z.object({
          product: z.string().min(1),
          quantity: z.number().min(1),
          purchasePrice: z.number().min(0),
        })
      )
      .min(1),
    paidAmount: z.number().min(0).default(0),
    invoiceNumber: z.string().optional(),
    notes: z.string().optional(),
  }),
});

export const purchaseIdParamSchema = z.object({
  params: z.object({
    purchaseId: z.string().min(1),
  }),
  query: z.object({}).optional(),
});

export const purchaseListQuerySchema = z.object({
  query: z.object({
    supplierId: z.string().optional(),
    status: z.string().optional(),
  }),
});
