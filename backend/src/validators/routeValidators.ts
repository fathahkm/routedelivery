import { z } from "zod";

export const createRouteSchema = z.object({
  body: z.object({
    name: z.string().min(1, "Route name is required"),
    description: z.string().optional(),
    isActive: z.boolean().optional(),
  }),
});

export const updateRouteSchema = z.object({
  body: z.object({
    name: z.string().min(1, "Route name is required").optional(),
    description: z.string().optional(),
    isActive: z.boolean().optional(),
  }),
});
