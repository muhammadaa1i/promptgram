import { z } from "zod";

/** Answer of PUT and DELETE /posts/{id}/like: the truth after the call. */
export const likeAnswerSchema = z.object({
  liked: z.boolean(),
  like_count: z.number().int().nonnegative(),
});

export type LikeAnswer = z.infer<typeof likeAnswerSchema>;
