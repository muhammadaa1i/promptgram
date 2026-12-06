import { ApiError } from "@/shared/api/errors";
import { GENERIC_MESSAGE, NETWORK_MESSAGE } from "@/shared/lib/error-messages";

export type CommentFailure =
  | { kind: "field"; message: string }
  | { kind: "gone" }
  | { kind: "form"; message: string | null };

/** Where a failed comment shows: under the box (422 on body), as "the post
 *  is gone" (404), or in one message above the form. message null = nothing
 *  to show (a 429 whose wait is over). */
export function toCommentError(err: unknown, waitLeft: number): CommentFailure {
  if (!(err instanceof ApiError)) {
    return { kind: "form", message: GENERIC_MESSAGE };
  }
  if (err.status === 404) return { kind: "gone" };
  switch (err.code) {
    case "validation_error":
      return err.field === "body"
        ? { kind: "field", message: err.message }
        : { kind: "form", message: err.message };
    case "rate_limited":
      return {
        kind: "form",
        message:
          waitLeft > 0
            ? `Too many comments. Try again in ${waitLeft} s.`
            : null,
      };
    case "network_error":
      return { kind: "form", message: NETWORK_MESSAGE };
    default:
      return { kind: "form", message: GENERIC_MESSAGE };
  }
}
