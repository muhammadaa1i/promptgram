import { ApiError } from "@/shared/api/errors";
import { GENERIC_MESSAGE, rateLimitedText } from "@/shared/lib/error-messages";

export const BOOKMARK_GONE_MESSAGE = "This post no longer exists";
export const BOOKMARK_FORBIDDEN_MESSAGE = "You cannot save this post";
export const BOOKMARK_LOGIN_MESSAGE = "Log in to save posts";
export const BOOKMARK_FAILED_MESSAGE = "Could not save the post";
const BOOKMARK_WAIT_MESSAGE = "Too many saves. Try again in a moment.";

/** The short text under the Save button for a failed save or unsave. */
export function bookmarkMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return GENERIC_MESSAGE;
  switch (error.status) {
    case 401:
      return BOOKMARK_LOGIN_MESSAGE;
    case 403:
      return BOOKMARK_FORBIDDEN_MESSAGE;
    case 404:
      return BOOKMARK_GONE_MESSAGE;
    case 429:
      return error.retryAfter === null
        ? BOOKMARK_WAIT_MESSAGE
        : rateLimitedText("saves", error.retryAfter);
  }
  if (error.status === 0 || error.status >= 500) return BOOKMARK_FAILED_MESSAGE;
  return GENERIC_MESSAGE;
}
