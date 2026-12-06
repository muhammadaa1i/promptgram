import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useSendGuard } from "./use-send-guard";

describe("useSendGuard", () => {
  it("lets one request start and refuses a second one at once", () => {
    const { result } = renderHook(() => useSendGuard());
    let first = false;
    let second = true;
    act(() => {
      first = result.current.begin();
      second = result.current.begin();
    });
    expect(first).toBe(true);
    expect(second).toBe(false);
    expect(result.current.busy).toBe(true);
  });

  it("lets the next request start after end", () => {
    const { result } = renderHook(() => useSendGuard());
    act(() => void result.current.begin());
    act(() => result.current.end());
    expect(result.current.busy).toBe(false);
    let again = false;
    act(() => {
      again = result.current.begin();
    });
    expect(again).toBe(true);
  });
});
