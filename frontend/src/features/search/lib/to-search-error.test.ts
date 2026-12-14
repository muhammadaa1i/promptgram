import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/api/errors";
import { GENERIC_MESSAGE, NETWORK_MESSAGE } from "@/shared/lib/error-messages";
import { toSearchError } from "./to-search-error";

describe("toSearchError", () => {
  it("gives the reason the API names for q", () => {
    const err = new ApiError(422, "validation_error", "Invalid", {
      fields: { q: "Use 2 to 100 characters" },
    });
    expect(toSearchError(err)).toBe("Use 2 to 100 characters");
  });

  it("falls back to the message of a 422 without a field", () => {
    const err = new ApiError(422, "validation_error", "Invalid");
    expect(toSearchError(err)).toBe("Invalid");
  });

  it("tells the wait of a 429", () => {
    const err = new ApiError(429, "rate_limited", "slow", { retryAfter: 7 });
    expect(toSearchError(err)).toBe("Too many searches. Try again in 7 s.");
  });

  it("uses a default wait when the 429 names none", () => {
    const err = new ApiError(429, "rate_limited", "slow");
    expect(toSearchError(err)).toBe("Too many searches. Try again in 5 s.");
  });

  it("says the network is down", () => {
    expect(toSearchError(new ApiError(0, "network_error", "x"))).toBe(
      NETWORK_MESSAGE,
    );
  });

  it("says something went wrong for a 5xx, a 403 or anything else", () => {
    expect(toSearchError(new ApiError(500, "internal_error", "x"))).toBe(
      GENERIC_MESSAGE,
    );
    expect(toSearchError(new ApiError(403, "forbidden", "x"))).toBe(
      GENERIC_MESSAGE,
    );
    expect(toSearchError(new Error("boom"))).toBe(GENERIC_MESSAGE);
  });
});
