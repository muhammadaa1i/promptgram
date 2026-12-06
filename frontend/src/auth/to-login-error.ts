import { ApiError } from "@/api/errors";

export const NETWORK_MESSAGE = "Cannot reach the server. Try again.";
export const GENERIC_MESSAGE = "Something went wrong. Try again.";
export const BAD_LOGIN_MESSAGE = "Wrong username, email or password.";

/** The one message above the login form. A wrong name and a wrong password
 *  read the same on purpose (the API answers the same). null = nothing to
 *  show (a 429 whose wait is over). */
export function toLoginError(err: unknown, waitLeft: number): string | null {
  if (!(err instanceof ApiError)) return GENERIC_MESSAGE;
  switch (err.code) {
    case "invalid_credentials":
      return BAD_LOGIN_MESSAGE;
    case "rate_limited":
      return waitLeft > 0
        ? `Too many attempts. Try again in ${waitLeft} s.`
        : null;
    case "network_error":
      return NETWORK_MESSAGE;
    case "validation_error":
      return err.message;
    default:
      return GENERIC_MESSAGE;
  }
}
