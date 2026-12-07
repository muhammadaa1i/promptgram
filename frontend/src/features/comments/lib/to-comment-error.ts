import { ApiError } from "@/shared/api/errors";
import { formMessage } from "@/shared/lib/error-messages";

export type CommentFailure =
  | { kind: "field"; message: string }
  | { kind: "gone" }
  | { kind: "form"; message: string | null };

/** Where a failed comment shows: under the box (422 on body), as "the post
 *  is gone" (404), or in one message above the form. message null = nothing
 *  to show (a 429 whose wait is over). */
export function toCommentError(err: unknown, waitLeft: number): CommentFailure {
  if (err instanceof ApiError) {
    if (err.status === 404) return { kind: "gone" };
    if (err.code === "validation_error") {
      const reason = err.fields["body"];
      return reason === undefined
        ? { kind: "form", message: err.message }
        : { kind: "field", message: reason };
    }
  }
  return { kind: "form", message: formMessage(err, waitLeft, "comments") };
}
