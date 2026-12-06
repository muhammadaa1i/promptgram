import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/api/errors";
import { DEFAULT_WAIT_SECONDS, isRateLimited, waitSeconds } from "./rate-limit";

const limited = (retryAfter: number | null) =>
  new ApiError(429, "rate_limited", "slow", { retryAfter });

describe("rate-limit", () => {
  it("knows a 429 from anything else", () => {
    expect(isRateLimited(limited(3))).toBe(true);
    expect(isRateLimited(new ApiError(500, "internal_error", "x"))).toBe(false);
    expect(isRateLimited(new Error("x"))).toBe(false);
    expect(isRateLimited(null)).toBe(false);
  });

  it("waits what Retry-After says", () => {
    expect(waitSeconds(limited(7))).toBe(7);
  });

  it("waits 60 s when there is no header", () => {
    expect(DEFAULT_WAIT_SECONDS).toBe(60);
    expect(waitSeconds(limited(null))).toBe(60);
  });
});
