import { clearCsrfToken } from "./csrf";
import type { ApiError } from "./errors";
import { isWrite } from "./method";
import type { HttpRequest } from "./types";

/** When a failed call is tried again, and what to fix first. */
export interface RetryRule {
  applies(error: ApiError, req: HttpRequest): boolean;
  prepare(): void;
}

/** The token is stale (new session elsewhere): drop it, the next attempt
 *  fetches a new one. */
export const csrfRetry: RetryRule = {
  applies: (error, req) => isWrite(req.method) && error.code === "csrf_failed",
  prepare: clearCsrfToken,
};

export const DEFAULT_RULES: readonly RetryRule[] = [csrfRetry];
