import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/api/errors";
import { GENERIC_MESSAGE, NETWORK_MESSAGE } from "@/shared/lib/error-messages";
import { toRegisterError } from "@/auth/to-register-error";

const err = (
  status: number,
  code: ApiError["code"],
  field: string | null = null,
) => new ApiError(status, code, "api text", { field });

describe("toRegisterError", () => {
  it("409 shows under the field it names", () => {
    expect(toRegisterError(err(409, "conflict", "username"), 0)).toEqual({
      kind: "field",
      field: "username",
      message: "This username is taken",
    });
    expect(toRegisterError(err(409, "conflict", "email"), 0)).toEqual({
      kind: "field",
      field: "email",
      message: "An account with this email already exists",
    });
  });

  it("422 shows the API text under its field", () => {
    expect(
      toRegisterError(err(422, "validation_error", "password"), 0),
    ).toEqual({ kind: "field", field: "password", message: "api text" });
  });

  it("an unknown field goes to the top", () => {
    expect(toRegisterError(err(422, "validation_error", "nope"), 0)).toEqual({
      kind: "form",
      message: "api text",
    });
    expect(toRegisterError(err(409, "conflict"), 0)).toEqual({
      kind: "form",
      message: "api text",
    });
  });

  it("429, network and everything else", () => {
    expect(toRegisterError(err(429, "rate_limited"), 5)).toEqual({
      kind: "form",
      message: "Too many attempts. Try again in 5 s.",
    });
    expect(toRegisterError(err(429, "rate_limited"), 0)).toEqual({
      kind: "form",
      message: null,
    });
    expect(toRegisterError(err(0, "network_error"), 0)).toEqual({
      kind: "form",
      message: NETWORK_MESSAGE,
    });
    expect(toRegisterError(err(500, "internal_error"), 0)).toEqual({
      kind: "form",
      message: GENERIC_MESSAGE,
    });
    expect(toRegisterError(new Error("x"), 0)).toEqual({
      kind: "form",
      message: GENERIC_MESSAGE,
    });
  });
});
