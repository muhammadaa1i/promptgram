import { z } from "zod";

// Courtesy checks only: the API is the judge (docs/frontend.md, section 6).
// The text stays as typed (prompt and notes are stored with their spaces);
// only the length is measured on the trimmed value, in characters.

const BAD_CHARACTER = "This text has a character that is not allowed";

function length(value: string): number {
  return [...value.trim()].length;
}

function text(noun: string, max: number, required: boolean) {
  const range = required ? `1 to ${max}` : `up to ${max}`;
  return z.string().superRefine((value, ctx) => {
    if (value.includes("\u0000")) {
      ctx.addIssue({ code: "custom", message: BAD_CHARACTER });
      return;
    }
    const size = length(value);
    if (required && size === 0) {
      ctx.addIssue({ code: "custom", message: `Enter ${noun}` });
    } else if (size > max) {
      ctx.addIssue({ code: "custom", message: `Use ${range} characters` });
    }
  });
}

export const postFormSchema = z.object({
  title: text("a title", 120, true),
  prompt: text("a prompt", 10000, true),
  model: text("a model", 60, true),
  notes: text("notes", 2000, false),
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
