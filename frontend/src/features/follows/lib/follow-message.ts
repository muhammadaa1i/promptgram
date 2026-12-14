import { ApiError } from "@/shared/api/errors";
import { GENERIC_MESSAGE, rateLimitedText } from "@/shared/lib/error-messages";

export const FOLLOW_GONE_MESSAGE = "This member no longer exists";
export const FOLLOW_SELF_MESSAGE = "You cannot follow yourself";
export const FOLLOW_FAILED_MESSAGE = "Could not save your follow";
const WAIT_DEFAULT = 5;

/** The short text under the follow button for a failed follow or
 *  unfollow. */
export function followMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return GENERIC_MESSAGE;
  if (error.status === 404) return FOLLOW_GONE_MESSAGE;
  if (error.status === 422) return FOLLOW_SELF_MESSAGE;
  if (error.status === 429) {
    return rateLimitedText("follows", error.retryAfter ?? WAIT_DEFAULT);
  }
  if (error.status === 0 || error.status >= 500) return FOLLOW_FAILED_MESSAGE;
  return GENERIC_MESSAGE;
}
