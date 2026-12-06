import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCooldown } from "@/hooks/use-cooldown";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("useCooldown", () => {
  it("counts down to zero and stops", () => {
    const { result } = renderHook(() => useCooldown());
    expect(result.current.left).toBe(0);
    act(() => result.current.start(2));
    expect(result.current.left).toBe(2);
    act(() => void vi.advanceTimersByTime(1000));
    expect(result.current.left).toBe(1);
    act(() => void vi.advanceTimersByTime(1000));
    expect(result.current.left).toBe(0);
    act(() => void vi.advanceTimersByTime(5000));
    expect(result.current.left).toBe(0);
  });
});
