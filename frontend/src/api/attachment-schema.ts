import { z } from "zod";

// Answer shape of docs/api.md ("Objects", attachment).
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

export type Attachment = z.infer<typeof attachmentSchema>;
