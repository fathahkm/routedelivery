import { z } from 'zod';

export const customerFormSchema = z.object({
  name: z.string().min(1, 'Customer name is required'),
  phone: z.string().min(5, 'Phone number must be at least 5 digits'),
  address: z.string().optional().default(''),
  route: z.string().optional().default(''),
  openingBalance: z.coerce.number().min(0, 'Opening balance must be 0 or greater').default(0),
  creditLimit: z.coerce.number().min(0, 'Credit limit must be 0 or greater'),
  notes: z.string().optional().default(''),
});

export type CustomerFormValues = z.infer<typeof customerFormSchema>;

export const routeFormSchema = z.object({
  name: z.string().min(1, 'Route name is required'),
  description: z.string().optional().default(''),
});

export type RouteFormValues = z.infer<typeof routeFormSchema>;

export const paymentCollectionFormSchema = z.object({
  amount: z.coerce.number().gt(0, 'Payment amount must be greater than zero'),
  paymentMethod: z.enum(['Cash', 'UPI', 'Credit'] as const),
  reference: z.string().optional().default(''),
  notes: z.string().optional().default(''),
});

export type PaymentCollectionFormValues = z.infer<typeof paymentCollectionFormSchema>;
