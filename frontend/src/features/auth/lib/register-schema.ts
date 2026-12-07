import { z } from "zod";
import { isOneOf } from "@/shared/lib/is-one-of";

// Courtesy checks only: the API is the judge (docs/frontend.md, section 6).
export const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Use 3 to 30 characters")
    .max(30, "Use 3 to 30 characters")
    .regex(/^[A-Za-z0-9_]+$/, "Letters, digits and _ only"),
  email: z
    .string()
    .trim()
    .min(1, "Enter your email")
    .max(254)
    .pipe(z.email("Enter a valid email")),
  password: z
    .string()
    .min(8, "Use 8 to 128 characters")
    .max(128, "Use 8 to 128 characters"),
});

export type RegisterValues = z.infer<typeof registerSchema>;
export type RegisterField = keyof RegisterValues;

export const isRegisterField = isOneOf<RegisterField>([
  "username",
  "email",
  "password",
]);
