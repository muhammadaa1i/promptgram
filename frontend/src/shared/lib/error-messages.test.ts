import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/api/errors";
import {
  formMessage,
  GENERIC_MESSAGE,
  NETWORK_MESSAGE,
  rateLimitedText,
} from "./error-messages";

describe("rateLimitedText", () => {
  it("names what there were too many of", () => {
    expect(rateLimitedText("attempts", 12)).toBe(
      "Too many attempts. Try again in 12 s.",
    );
    expect(rateLimitedText("comments", 1)).toBe(
      "Too many comments. Try again in 1 s.",
    );
  });
});

describe("formMessage", () => {
  const api = (status: number, code: ApiError["code"]) =>
    new ApiError(status, code, "x");

  it("says generic for something that is not an API error", () => {
    expect(formMessage(new Error("boom"), 0, "requests")).toBe(GENERIC_MESSAGE);
  });

  it("counts a 429 down, and says nothing once the wait is over", () => {
    const err = api(429, "rate_limited");
    expect(formMessage(err, 5, "requests")).toBe(
      "Too many requests. Try again in 5 s.",
    );
    expect(formMessage(err, 0, "requests")).toBeNull();
  });

  it("says the server cannot be reached for a network error", () => {
    expect(formMessage(api(0, "network_error"), 0, "x")).toBe(NETWORK_MESSAGE);
  });

  it("says generic for any other code", () => {
    expect(formMessage(api(500, "internal_error"), 0, "x")).toBe(
      GENERIC_MESSAGE,
    );
  });
});
