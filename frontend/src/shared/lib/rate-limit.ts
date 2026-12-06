import { ApiError } from "@/shared/api/errors";

export const DEFAULT_WAIT_SECONDS = 60;

/** Is this the server saying "too many requests" (429)? */
export function isRateLimited(err: unknown): err is ApiError {
  return err instanceof ApiError && err.code === "rate_limited";
}

/** How long to wait: the Retry-After header, or a minute when it is missing. */
export function waitSeconds(err: ApiError): number {
  return err.retryAfter ?? DEFAULT_WAIT_SECONDS;
}
