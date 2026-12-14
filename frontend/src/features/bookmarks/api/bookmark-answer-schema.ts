import { z } from "zod";

/** Answer of PUT and DELETE /posts/{id}/bookmark: the truth after the call
 *  (docs/api.md, "Bookmarks"). */
export const bookmarkAnswerSchema = z.object({
  bookmarked: z.boolean(),
});

export type BookmarkAnswer = z.infer<typeof bookmarkAnswerSchema>;
