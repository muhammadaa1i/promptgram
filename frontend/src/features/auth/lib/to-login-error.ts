import { ApiError } from "@/shared/api/errors";
import { formMessage } from "@/shared/lib/error-messages";

export const BAD_LOGIN_MESSAGE = "Wrong username, email or password.";

/** The one message above the login form. A wrong name and a wrong password
 *  read the same on purpose (the API answers the same). null = nothing to
 *  show (a 429 whose wait is over). */
export function toLoginError(err: unknown, waitLeft: number): string | null {
  if (err instanceof ApiError) {
    if (err.code === "invalid_credentials") return BAD_LOGIN_MESSAGE;
    if (err.code === "validation_error") return err.message;
  }
  return formMessage(err, waitLeft, "attempts");
}
