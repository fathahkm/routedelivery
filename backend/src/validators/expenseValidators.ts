import { z } from "zod";

export const createExpenseSchema = z.object({
  body: z.object({
    title: z.string().min(1),
    category: z.string().optional(),
    amount: z.number().min(0),
    date: z.string().min(1),
    notes: z.string().optional(),
  }),
});

export const updateExpenseSchema = z.object({
  body: z.object({
    title: z.string().min(1).optional(),
    category: z.string().optional(),
    amount: z.number().min(0).optional(),
    date: z.string().optional(),
    notes: z.string().optional(),
  }),
});

