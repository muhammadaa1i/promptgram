import { z } from "zod";

// Courtesy checks only: the API is the judge (docs/frontend.md, section 6).
// The text stays as typed; only the length is measured on the trimmed value,
// in characters (a smiley counts as one).

const BAD_CHARACTER = "This text has a character that is not allowed";

function length(value: string): number {
  return [...value.trim()].length;
}

/** A text field: no NUL character, at most `max` characters trimmed, and
 *  at least one when `required`. `noun` reads "Enter <noun>". */
export function textRule(noun: string, max: number, required: boolean) {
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
