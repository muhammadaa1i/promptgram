import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/api/errors";
import { GENERIC_MESSAGE } from "@/shared/lib/error-messages";
import {
  FOLLOW_FAILED_MESSAGE,
  FOLLOW_GONE_MESSAGE,
  FOLLOW_SELF_MESSAGE,
  followMessage,
} from "./follow-message";

const err = (status: number, retryAfter?: number) =>
  new ApiError(status, "internal_error", "x", {
    retryAfter: retryAfter ?? null,
  });

describe("followMessage", () => {
  it("names a member who is gone", () => {
    expect(followMessage(err(404))).toBe(FOLLOW_GONE_MESSAGE);
  });

  it("refuses following yourself", () => {
    expect(followMessage(err(422))).toBe(FOLLOW_SELF_MESSAGE);
  });

  it("tells the wait of a 429, with a default", () => {
    expect(followMessage(err(429, 8))).toBe(
      "Too many follows. Try again in 8 s.",
    );
    expect(followMessage(err(429))).toBe("Too many follows. Try again in 5 s.");
  });

  it("says it could not save on 5xx and network errors", () => {
    expect(followMessage(err(500))).toBe(FOLLOW_FAILED_MESSAGE);
    expect(followMessage(err(0))).toBe(FOLLOW_FAILED_MESSAGE);
  });

  it("falls back to the shared text", () => {
    expect(followMessage(err(403))).toBe(GENERIC_MESSAGE);
    expect(followMessage(new Error("x"))).toBe(GENERIC_MESSAGE);
  });
});
