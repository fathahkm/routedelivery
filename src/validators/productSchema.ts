import { z } from 'zod';

export const productFormSchema = z.object({
  name: z.string().min(1, 'Product name is required'),
  sku: z.string().min(1, 'SKU / Barcode code is required'),
  category: z.string().default('General'),
  unit: z.string().default('Pcs'),
  purchasePrice: z.coerce.number().min(0, 'Purchase price must be 0 or greater'),
  sellingPrice: z.coerce.number().min(0, 'Selling price must be 0 or greater'),
  currentStock: z.coerce.number().min(0, 'Initial stock must be 0 or greater'),
  lowStockThreshold: z.coerce.number().min(0, 'Threshold must be 0 or greater'),
});

export type ProductFormValues = z.infer<typeof productFormSchema>;

export const stockAdjustmentFormSchema = z.object({
  quantity: z.coerce.number().refine((val) => val !== 0, {
    message: 'Quantity change cannot be zero',
  }),
  movementType: z.enum(['ADJUSTMENT', 'DAMAGE'] as const),
  notes: z.string().min(1, 'Please enter a reason or notes'),
});

export type StockAdjustmentFormValues = z.infer<typeof stockAdjustmentFormSchema>;
