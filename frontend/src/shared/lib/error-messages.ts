import { ApiError } from "@/shared/api/errors";

// Texts every form shares when the answer says nothing more specific.
export const NETWORK_MESSAGE = "Cannot reach the server. Try again.";
export const GENERIC_MESSAGE = "Something went wrong. Try again.";

/** The wait after a 429, e.g. "Too many comments. Try again in 5 s." */
export function rateLimitedText(noun: string, seconds: number): string {
  return `Too many ${noun}. Try again in ${seconds} s.`;
}

/** The message above a form for the cases every form treats alike: a
 *  429 (null once the wait is over), no network, anything unknown. A form
 *  asks for its own cases first and falls back to this one. */
export function formMessage(
  err: unknown,
  waitLeft: number,
  noun: string,
): string | null {
  if (!(err instanceof ApiError)) return GENERIC_MESSAGE;
  switch (err.code) {
    case "rate_limited":
      return waitLeft > 0 ? rateLimitedText(noun, waitLeft) : null;
    case "network_error":
      return NETWORK_MESSAGE;
    default:
      return GENERIC_MESSAGE;
  }
}
