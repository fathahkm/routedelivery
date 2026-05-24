import { z } from "zod";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneRegex = /^\+?[0-9]{7,15}$/;

export const loginSchema = z.object({
  body: z.object({
    identifier: z
      .string()
      .min(1, "Email or phone is required")
      .refine(
        (value) => emailRegex.test(value) || phoneRegex.test(value),
        "Enter a valid email or phone number"
      ),
    password: z.string().min(6),
  }),
});

export const createUserSchema = z.object({
  body: z.object({
    name: z.string().min(1),
    phone: z.string().min(5),
    email: z.string().email(),
    password: z.string().min(6),
    role: z.string(),
  }),
});
