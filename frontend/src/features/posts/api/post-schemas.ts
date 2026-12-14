import { z } from "zod";
import { attachmentSchema } from "@/features/attachments";

// Answer shapes of docs/api.md ("Objects"). Types come from the schemas.

const authorSchema = z.object({
  id: z.number().int(),
  username: z.string(),
});

export const postSchema = z.object({
  id: z.number().int(),
  author: authorSchema,
  title: z.string(),
  prompt: z.string(),
  model: z.string().nullable(),
  description: z.string().nullable(),
  edited: z.boolean(),
  created_at: z.string(),
  updated_at: z.string(),
  like_count: z.number().int(),
  comment_count: z.number().int(),
  liked_by_me: z.boolean(),
  // a backend from before bookmarks sends no flag: not saved
  bookmarked_by_me: z.boolean().default(false),
  attachments: z.array(attachmentSchema),
});

export const postPageSchema = z.object({
  items: z.array(postSchema),
  next_cursor: z.string().nullable(),
});

export type Post = z.infer<typeof postSchema>;
export type PostPage = z.infer<typeof postPageSchema>;
