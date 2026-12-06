import { z } from "zod";

// Answer shapes of docs/api.md ("Objects" and "Auth"). Every API answer is
// parsed with one of these at the boundary; types come from the schema.

export const csrfAnswerSchema = z.object({ csrf_token: z.string() });

export const userSchema = z.object({
  id: z.number().int(),
  username: z.string(),
  email: z.string(),
  created_at: z.string(),
});

export const userWithCsrfSchema = z.object({
  user: userSchema,
  csrf_token: z.string(),
});

export type User = z.infer<typeof userSchema>;
