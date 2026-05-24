import { z } from "zod";

export const collectCustomerPaymentSchema = z.object({
  body: z.object({
    customerId: z.string().min(1, "Customer ID is required"),
    amount: z.number().gt(0, "Collection amount must be greater than zero"),
    paymentMethod: z.string().min(1, "Payment method is required"),
    paymentDate: z.string().optional(),
    reference: z.string().optional(),
    notes: z.string().optional(),
  }),
});

export const paySupplierSchema = z.object({
  body: z.object({
    supplierId: z.string().min(1, "Supplier ID is required"),
    amount: z.number().gt(0, "Payment amount must be greater than zero"),
    referenceId: z.string().min(1, "Reference ID is required"),
    paymentDate: z.string().optional(),
    reference: z.string().optional(),
    notes: z.string().optional(),
  }),
});

export const supplierPaymentHistorySchema = z.object({
  query: z.object({
    supplierId: z.string().min(1, "Supplier ID is required"),
    limit: z.string().optional(),
  }),
});
