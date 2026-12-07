import { z } from "zod";
import { isOneOf } from "@/shared/lib/is-one-of";
import { textRule } from "@/shared/lib/text-rule";

export const postFormSchema = z.object({
  title: textRule("a title", 120, true),
  prompt: textRule("a prompt", 10000, true),
  model: textRule("a model", 60, false),
  description: textRule("description", 2000, false),
});

export type PostFormValues = z.infer<typeof postFormSchema>;
export type PostField = keyof PostFormValues;

export const isPostField = isOneOf<PostField>([
  "title",
  "prompt",
  "model",
  "description",
]);
