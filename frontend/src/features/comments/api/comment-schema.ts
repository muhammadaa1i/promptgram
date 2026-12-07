import { z } from "zod";

// Answer shapes of docs/api.md ("Objects" and "Comments").

export const commentSchema = z.object({
  id: z.number().int(),
  post_id: z.number().int(),
  author: z.object({ id: z.number().int(), username: z.string() }),
  body: z.string(),
  created_at: z.string(),
});

export const commentPageSchema = z.object({
  items: z.array(commentSchema),
  next_cursor: z.string().nullable(),
});

export type Comment = z.infer<typeof commentSchema>;
export type CommentPage = z.infer<typeof commentPageSchema>;
