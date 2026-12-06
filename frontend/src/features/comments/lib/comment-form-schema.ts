import { z } from "zod";
import { textRule } from "@/shared/lib/text-rule";

const COMMENT_MAX = 1000;

export const commentFormSchema = z.object({
  body: textRule("a comment", COMMENT_MAX, true),
});

export type CommentFormValues = z.infer<typeof commentFormSchema>;
