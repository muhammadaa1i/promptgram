import { z } from "zod";

// Courtesy checks only: the API is the judge (docs/frontend.md, section 6).
export const loginSchema = z.object({
  login: z.string().trim().min(1, "Enter your username or email").max(254),
  password: z.string().min(1, "Enter your password").max(128),
});

export type LoginValues = z.infer<typeof loginSchema>;
