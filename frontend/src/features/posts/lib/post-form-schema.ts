import { z } from "zod";
import { textRule } from "@/shared/lib/text-rule";

export const postFormSchema = z.object({
  title: textRule("a title", 120, true),
  prompt: textRule("a prompt", 10000, true),
  model: textRule("a model", 60, true),
  notes: textRule("notes", 2000, false),
});

export type PostFormValues = z.infer<typeof postFormSchema>;
export type PostField = keyof PostFormValues;

export function isPostField(name: string | null): name is PostField {
  return (
    name === "title" ||
    name === "prompt" ||
    name === "model" ||
    name === "notes"
  );
}
