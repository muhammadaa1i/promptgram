import { ApiError } from "@/shared/api/errors";
import { formMessage } from "@/shared/lib/error-messages";
import { fieldErrors } from "@/shared/lib/field-errors";
import type { FieldText } from "@/shared/lib/field-errors";
import { isRegisterField } from "./register-schema";
import type { RegisterField } from "./register-schema";

export type RegisterFailure =
  | { kind: "fields"; errors: FieldText<RegisterField>[] }
  | { kind: "form"; message: string | null };

const TAKEN: Record<RegisterField, string> = {
  username: "This username is taken",
  email: "An account with this email already exists",
  password: "This password is not accepted",
};

/** Where an API error shows: under every input it names (409, 422), or in
 *  one message above the form. message null = nothing to show (429 over). */
export function toRegisterError(
  err: unknown,
  waitLeft: number,
): RegisterFailure {
  if (err instanceof ApiError) {
    const errors = fieldErrors(err, isRegisterField);
    if (errors.length > 0 && err.code === "conflict") {
      return {
        kind: "fields",
        errors: errors.map(({ field }) => ({ field, message: TAKEN[field] })),
      };
    }
    if (errors.length > 0 && err.code === "validation_error") {
      return { kind: "fields", errors };
    }
    if (err.code === "validation_error" || err.code === "conflict") {
      return { kind: "form", message: err.message };
    }
  }
  return { kind: "form", message: formMessage(err, waitLeft, "attempts") };
}
