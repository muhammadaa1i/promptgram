import { ApiError } from "@/shared/api/errors";
import { GENERIC_MESSAGE, NETWORK_MESSAGE } from "@/shared/lib/error-messages";
import { isPostField } from "@/posts/post-form-schema";
import type { PostField } from "@/posts/post-form-schema";

export type PostFailure =
  | { kind: "field"; field: PostField; message: string }
  | { kind: "forbidden" }
  | { kind: "gone" }
  | { kind: "form"; message: string | null };

/** Where an API error shows: under the input it names (422), as a whole
 *  screen (403: not yours, 404: gone), or in one message above the form.
 *  message null = nothing to show (a 429 whose wait is over). */
export function toPostError(err: unknown, waitLeft: number): PostFailure {
  if (!(err instanceof ApiError)) {
    return { kind: "form", message: GENERIC_MESSAGE };
  }
  if (err.status === 403 && err.code === "forbidden") {
    return { kind: "forbidden" };
  }
  if (err.status === 404) return { kind: "gone" };
  if (err.code === "validation_error") {
    const { field } = err;
    return isPostField(field)
      ? { kind: "field", field, message: err.message }
      : { kind: "form", message: err.message };
  }
  switch (err.code) {
    case "rate_limited":
      return {
        kind: "form",
        message:
          waitLeft > 0
            ? `Too many requests. Try again in ${waitLeft} s.`
            : null,
      };
    case "network_error":
      return { kind: "form", message: NETWORK_MESSAGE };
    default:
      return { kind: "form", message: GENERIC_MESSAGE };
  }
}
