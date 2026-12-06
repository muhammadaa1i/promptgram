import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/shared/api/errors";
import { formMessage } from "@/shared/lib/error-messages";
import { useFormFailure } from "./use-form-failure";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

type Failure =
  { kind: "field"; message: string } | { kind: "form"; message: string | null };

function toFailure(err: unknown, waitLeft: number): Failure {
  if (err instanceof ApiError && err.field === "name") {
    return { kind: "field", message: err.message };
  }
  return { kind: "form", message: formMessage(err, waitLeft, "tries") };
}

const limited = (retryAfter: number) =>
  new ApiError(429, "rate_limited", "slow", { retryAfter });

describe("useFormFailure", () => {
  it("has no failure before anything went wrong", () => {
    const { result } = renderHook(() => useFormFailure(toFailure));
    expect(result.current.failure).toBeNull();
    expect(result.current.waitLeft).toBe(0);
  });

  it("returns the failure so the caller can route a field error", () => {
    const { result } = renderHook(() => useFormFailure(toFailure));
    const err = new ApiError(422, "validation_error", "Taken", {
      fields: { name: "Taken" },
    });
    let seen: Failure | null = null;
    act(() => {
      seen = result.current.record(err);
    });
    expect(seen).toEqual({ kind: "field", message: "Taken" });
    expect(result.current.failure).toEqual({ kind: "field", message: "Taken" });
  });

  it("counts the wait of a 429 down in the message, then drops it", () => {
    const { result } = renderHook(() => useFormFailure(toFailure));
    act(() => void result.current.record(limited(2)));
    expect(result.current.failure).toEqual({
      kind: "form",
      message: "Too many tries. Try again in 2 s.",
    });
    act(() => void vi.advanceTimersByTime(1000));
    expect(result.current.failure).toEqual({
      kind: "form",
      message: "Too many tries. Try again in 1 s.",
    });
    act(() => void vi.advanceTimersByTime(1000));
    expect(result.current.waitLeft).toBe(0);
    expect(result.current.failure).toEqual({ kind: "form", message: null });
  });

  it("forgets the failure on clear", () => {
    const { result } = renderHook(() => useFormFailure(toFailure));
    act(() => void result.current.record(new Error("boom")));
    expect(result.current.failure).not.toBeNull();
    act(() => result.current.clear());
    expect(result.current.failure).toBeNull();
  });
});
