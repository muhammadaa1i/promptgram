import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/shared/api/errors";
import { useRateLimitWait } from "./use-rate-limit-wait";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const limited = (retryAfter: number | null) =>
  new ApiError(429, "rate_limited", "slow", { retryAfter });

describe("useRateLimitWait", () => {
  it("starts the wait of a 429 and counts it down", () => {
    const { result } = renderHook(() => useRateLimitWait());
    act(() => result.current.onError(limited(2)));
    expect(result.current.left).toBe(2);
    act(() => void vi.advanceTimersByTime(1000));
    expect(result.current.left).toBe(1);
    act(() => void vi.advanceTimersByTime(1000));
    expect(result.current.left).toBe(0);
  });

  it("waits 60 s when the 429 has no Retry-After", () => {
    const { result } = renderHook(() => useRateLimitWait());
    act(() => result.current.onError(limited(null)));
    expect(result.current.left).toBe(60);
  });

  it("ignores every other failure", () => {
    const { result } = renderHook(() => useRateLimitWait());
    act(() => result.current.onError(new ApiError(500, "internal_error", "x")));
    act(() => result.current.onError(new Error("boom")));
    expect(result.current.left).toBe(0);
  });
});
