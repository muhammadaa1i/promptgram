import { z } from "zod";

// Answer shapes of docs/api.md ("Objects"). Types come from the schemas.

export const authorSchema = z.object({ username: z.string() });

export const attachmentSchema = z.object({
  id: z.number().int(),
  post_id: z.number().int(),
  kind: z.enum(["image", "file"]),
  content_type: z.string(),
  original_name: z.string(),
  size_bytes: z.number().int(),
  url: z.string(),
  created_at: z.string(),
});

export const postSchema = z.object({
  id: z.number().int(),
  author: authorSchema,
  title: z.string(),
  prompt: z.string(),
  model: z.string(),
  notes: z.string().nullable(),
  created_at: z.string(),
  edited_at: z.string().nullable(),
  like_count: z.number().int(),
  comment_count: z.number().int(),
  liked_by_me: z.boolean(),
  attachments: z.array(attachmentSchema),
});

export const postPageSchema = z.object({
  items: z.array(postSchema),
  next_cursor: z.string().nullable(),
});

export const profileSchema = z.object({
  username: z.string(),
  created_at: z.string(),
  post_count: z.number().int(),
});

export type Attachment = z.infer<typeof attachmentSchema>;
export type Post = z.infer<typeof postSchema>;
export type PostPage = z.infer<typeof postPageSchema>;
export type Profile = z.infer<typeof profileSchema>;
