import { ApiError } from "@/shared/api/errors";
import {
  GENERIC_MESSAGE,
  NETWORK_MESSAGE,
  rateLimitedText,
} from "@/shared/lib/error-messages";

const WAIT_DEFAULT = 5;

/** The text over the results when a search failed: the API's own reason
 *  for a 422 on `q`, a wait for a 429, the shared texts for the rest. */
export function toSearchError(err: unknown): string {
  if (!(err instanceof ApiError)) return GENERIC_MESSAGE;
  if (err.code === "validation_error") {
    return err.fields["q"] ?? err.message;
  }
  if (err.code === "rate_limited") {
    return rateLimitedText("searches", err.retryAfter ?? WAIT_DEFAULT);
  }
  return err.code === "network_error" ? NETWORK_MESSAGE : GENERIC_MESSAGE;
}
