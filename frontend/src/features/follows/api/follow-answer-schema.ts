import { z } from "zod";

/** Answer of PUT and DELETE /users/{username}/follow: the truth after the
 *  call. */
export const followAnswerSchema = z.object({
  following: z.boolean(),
  follower_count: z.number().int().nonnegative(),
});

export type FollowAnswer = z.infer<typeof followAnswerSchema>;
