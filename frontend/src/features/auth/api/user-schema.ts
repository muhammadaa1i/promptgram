import { z } from "zod";

export const userSchema = z.object({
  id: z.number().int(),
  username: z.string(),
  email: z.string(),
  created_at: z.string(),
});

export type User = z.infer<typeof userSchema>;
