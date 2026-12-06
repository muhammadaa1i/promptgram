import { ApiError } from "@/shared/api/errors";
import { GENERIC_MESSAGE, NETWORK_MESSAGE } from "@/shared/lib/error-messages";
import { isRegisterField } from "@/auth/register-schema";
import type { RegisterField } from "@/auth/register-schema";

export type RegisterFailure =
  | { kind: "field"; field: RegisterField; message: string }
  | { kind: "form"; message: string | null };

const TAKEN: Record<RegisterField, string> = {
  username: "This username is taken",
  email: "An account with this email already exists",
  password: "This password is not accepted",
};

/** Where an API error shows: under the input it names (409, 422), or in
 *  one message above the form. message null = nothing to show (429 over). */
export function toRegisterError(
  err: unknown,
  waitLeft: number,
): RegisterFailure {
  if (!(err instanceof ApiError)) {
    return { kind: "form", message: GENERIC_MESSAGE };
  }
  const { field } = err;
  if (isRegisterField(field)) {
    if (err.code === "conflict") {
      return { kind: "field", field, message: TAKEN[field] };
    }
    if (err.code === "validation_error") {
      return { kind: "field", field, message: err.message };
    }
  }
  switch (err.code) {
    case "rate_limited":
      return {
        kind: "form",
        message:
          waitLeft > 0
            ? `Too many attempts. Try again in ${waitLeft} s.`
            : null,
      };
    case "network_error":
      return { kind: "form", message: NETWORK_MESSAGE };
    case "validation_error":
    case "conflict":
      return { kind: "form", message: err.message };
    default:
      return { kind: "form", message: GENERIC_MESSAGE };
  }
}
