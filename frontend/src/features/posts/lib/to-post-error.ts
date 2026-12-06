import { ApiError } from "@/shared/api/errors";
import { formMessage } from "@/shared/lib/error-messages";
import { fieldErrors } from "@/shared/lib/field-errors";
import type { FieldText } from "@/shared/lib/field-errors";
import { isPostField } from "./post-form-schema";
import type { PostField } from "./post-form-schema";

export type PostFailure =
  | { kind: "fields"; errors: FieldText<PostField>[] }
  | { kind: "forbidden" }
  | { kind: "gone" }
  | { kind: "form"; message: string | null };

/** Where an API error shows: under every input it names (422), as a whole
 *  screen (403: not yours, 404: gone), or in one message above the form.
 *  message null = nothing to show (a 429 whose wait is over). */
export function toPostError(err: unknown, waitLeft: number): PostFailure {
  if (err instanceof ApiError) {
    if (err.status === 403 && err.code === "forbidden") {
      return { kind: "forbidden" };
    }
    if (err.status === 404) return { kind: "gone" };
    if (err.code === "validation_error") {
      const errors = fieldErrors(err, isPostField);
      return errors.length > 0
        ? { kind: "fields", errors }
        : { kind: "form", message: err.message };
    }
  }
  return { kind: "form", message: formMessage(err, waitLeft, "requests") };
}
