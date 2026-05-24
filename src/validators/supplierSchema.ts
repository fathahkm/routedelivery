import { z } from 'zod';

const phoneRegex = /^\+?[0-9]{7,15}$/;

export const supplierSchema = z.object({
  name: z.string().min(1, 'Supplier name is required'),
  phone: z
    .string()
    .min(7, 'Phone number is required')
    .refine((value) => phoneRegex.test(value), 'Enter a valid phone number'),
  address: z.string().optional(),
  notes: z.string().optional(),
  openingBalance: z
    .string()
    .optional()
    .refine((value) => !value || /^\d+(\.\d{1,2})?$/.test(value), 'Enter a valid amount'),
});

export type SupplierFormValues = z.infer<typeof supplierSchema>;
