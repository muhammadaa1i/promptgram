import { z } from "zod";

// Answer shape of docs/api.md ("Objects", user profile).
export const profileSchema = z.object({
  username: z.string(),
  created_at: z.string(),
  post_count: z.number().int(),
  follower_count: z.number().int().nonnegative(),
  following_count: z.number().int().nonnegative(),
  followed_by_me: z.boolean(),
});

export type Profile = z.infer<typeof profileSchema>;
