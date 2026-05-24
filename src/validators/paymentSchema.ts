import { z } from 'zod';

export const supplierPaymentSchema = z.object({
  amount: z
    .string()
    .min(1, 'Amount is required')
    .transform((value) => Number(value)),
  notes: z.string().optional(),
});

export type SupplierPaymentValues = z.infer<typeof supplierPaymentSchema>;
