import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/api/errors";
import { GENERIC_MESSAGE } from "@/shared/lib/error-messages";
import {
  BOOKMARK_FAILED_MESSAGE,
  BOOKMARK_FORBIDDEN_MESSAGE,
  BOOKMARK_GONE_MESSAGE,
  BOOKMARK_LOGIN_MESSAGE,
  bookmarkMessage,
} from "./bookmark-message";

type Code = ConstructorParameters<typeof ApiError>[1];
const err = (status: number, code: Code) => new ApiError(status, code, "x");

describe("bookmarkMessage", () => {
  it("says the post is gone for a 404", () => {
    expect(bookmarkMessage(err(404, "not_found"))).toBe(BOOKMARK_GONE_MESSAGE);
  });

  it("says it is not allowed for a 403", () => {
    expect(bookmarkMessage(err(403, "forbidden"))).toBe(
      BOOKMARK_FORBIDDEN_MESSAGE,
    );
  });

  it("asks to log in for a 401", () => {
    expect(bookmarkMessage(err(401, "unauthorized"))).toBe(
      BOOKMARK_LOGIN_MESSAGE,
    );
  });

  it("says to wait for a 429, with the seconds when known", () => {
    const wait = new ApiError(429, "rate_limited", "x", { retryAfter: 7 });
    expect(bookmarkMessage(wait)).toBe("Too many saves. Try again in 7 s.");
    expect(bookmarkMessage(err(429, "rate_limited"))).toBe(
      "Too many saves. Try again in a moment.",
    );
  });

  it("says it could not be saved on a 5xx or a lost network", () => {
    expect(bookmarkMessage(err(500, "internal_error"))).toBe(
      BOOKMARK_FAILED_MESSAGE,
    );
    expect(bookmarkMessage(err(0, "network_error"))).toBe(
      BOOKMARK_FAILED_MESSAGE,
    );
  });

  it("falls back to the generic text (422, anything else)", () => {
    expect(bookmarkMessage(err(422, "validation_error"))).toBe(GENERIC_MESSAGE);
    expect(bookmarkMessage(new Error("boom"))).toBe(GENERIC_MESSAGE);
  });
});
