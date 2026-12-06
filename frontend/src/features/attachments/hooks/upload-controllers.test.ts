import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useUploadControllers } from "./upload-controllers";

describe("useUploadControllers", () => {
  it("cancels one upload by its key and no other", () => {
    const { result } = renderHook(() => useUploadControllers());
    const one = result.current.begin(1);
    const two = result.current.begin(2);
    result.current.cancel(1);
    expect(one.aborted).toBe(true);
    expect(two.aborted).toBe(false);
  });

  it("ignores a cancel for an upload that is over", () => {
    const { result } = renderHook(() => useUploadControllers());
    const signal = result.current.begin(1);
    result.current.finish(1);
    result.current.cancel(1);
    expect(signal.aborted).toBe(false);
  });

  it("aborts what is still running when the screen is left", () => {
    const { result, unmount } = renderHook(() => useUploadControllers());
    const running = result.current.begin(1);
    const finished = result.current.begin(2);
    result.current.finish(2);
    unmount();
    expect(running.aborted).toBe(true);
    expect(finished.aborted).toBe(false);
  });
});
