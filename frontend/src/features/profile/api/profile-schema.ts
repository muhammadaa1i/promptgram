import { z } from "zod";

// Answer shape of docs/api.md ("Objects", user profile).
export const profileSchema = z.object({
  username: z.string(),
  created_at: z.string(),
  post_count: z.number().int(),
  // a backend from before follows sends none of these three: no follows
  follower_count: z.number().int().nonnegative().default(0),
  following_count: z.number().int().nonnegative().default(0),
  followed_by_me: z.boolean().default(false),
});

export type Profile = z.infer<typeof profileSchema>;
