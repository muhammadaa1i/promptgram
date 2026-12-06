import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/api/errors";
import { BAD_LOGIN_MESSAGE, toLoginError } from "@/auth/to-login-error";
import { GENERIC_MESSAGE, NETWORK_MESSAGE } from "@/shared/lib/error-messages";

const err = (status: number, code: ApiError["code"], message = "m") =>
  new ApiError(status, code, message);

describe("toLoginError", () => {
  it("one text for a wrong name or password", () => {
    expect(toLoginError(err(401, "invalid_credentials"), 0)).toBe(
      BAD_LOGIN_MESSAGE,
    );
  });

  it("shows the wait while it lasts, nothing after", () => {
    expect(toLoginError(err(429, "rate_limited"), 12)).toBe(
      "Too many attempts. Try again in 12 s.",
    );
    expect(toLoginError(err(429, "rate_limited"), 0)).toBeNull();
  });

  it("maps network, validation, and everything else", () => {
    expect(toLoginError(err(0, "network_error"), 0)).toBe(NETWORK_MESSAGE);
    expect(toLoginError(err(422, "validation_error", "Too long"), 0)).toBe(
      "Too long",
    );
    expect(toLoginError(err(500, "internal_error"), 0)).toBe(GENERIC_MESSAGE);
    expect(toLoginError(new Error("x"), 0)).toBe(GENERIC_MESSAGE);
  });
});
