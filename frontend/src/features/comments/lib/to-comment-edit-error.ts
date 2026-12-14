import { ApiError } from "@/shared/api/errors";
import { formMessage } from "@/shared/lib/error-messages";

export const FORBIDDEN_MESSAGE = "You can only edit your own comments.";
export const GONE_MESSAGE = "This comment no longer exists.";

export type CommentEditFailure =
  | { kind: "field"; message: string }
  | { kind: "stale"; message: string }
  | { kind: "form"; message: string | null };

/** Where a failed edit shows: under the box (validation on body), as a
 *  note over the list (403 not yours, 404 gone: the list is read again), or
 *  in one message above the box. message null = nothing to show (a 429
 *  whose wait is over). */
export function toCommentEditError(
  err: unknown,
  waitLeft: number,
): CommentEditFailure {
  if (err instanceof ApiError) {
    if (err.status === 403 && err.code === "forbidden") {
      return { kind: "stale", message: FORBIDDEN_MESSAGE };
    }
    if (err.status === 404) return { kind: "stale", message: GONE_MESSAGE };
    if (err.code === "validation_error") {
      const reason = err.fields["body"];
      return reason === undefined
        ? { kind: "form", message: err.message }
        : { kind: "field", message: reason };
    }
  }
  return { kind: "form", message: formMessage(err, waitLeft, "edits") };
}
