import { ApiError } from "@/shared/api/errors";
import { GENERIC_MESSAGE } from "@/shared/lib/error-messages";

export const LIKE_GONE_MESSAGE = "This post no longer exists";
export const LIKE_FAILED_MESSAGE = "Could not save your like";

/** The short text under the like button for a failed like or unlike. */
export function likeMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return GENERIC_MESSAGE;
  if (error.status === 404) return LIKE_GONE_MESSAGE;
  if (error.status === 0 || error.status >= 500) return LIKE_FAILED_MESSAGE;
  return GENERIC_MESSAGE;
}
