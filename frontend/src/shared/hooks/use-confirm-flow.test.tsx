import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useConfirmFlow } from "./use-confirm-flow";

const say = (err: unknown) => (err instanceof Error ? err.message : "?");

describe("useConfirmFlow", () => {
  it("starts closed, opens on ask, closes on cancel", () => {
    const { result } = renderHook(() =>
      useConfirmFlow(() => Promise.resolve(), say),
    );
    expect(result.current.step).toEqual({ kind: "closed" });
    act(() => result.current.ask());
    expect(result.current.step).toEqual({ kind: "asking", error: null });
    act(() => result.current.cancel());
    expect(result.current.step).toEqual({ kind: "closed" });
  });

  it("closes after the work is done", async () => {
    const run = vi.fn(() => Promise.resolve());
    const { result } = renderHook(() => useConfirmFlow(run, say));
    act(() => result.current.ask());
    act(() => result.current.confirm());
    await waitFor(() => expect(result.current.step.kind).toBe("closed"));
    expect(run).toHaveBeenCalledTimes(1);
    expect(result.current.busy).toBe(false);
  });

  it("stays open with the message when the work fails, then retries", async () => {
    const run = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new Error("no way"))
      .mockResolvedValueOnce(undefined);
    const { result } = renderHook(() => useConfirmFlow(run, say));
    act(() => result.current.ask());
    act(() => result.current.confirm());
    await waitFor(() =>
      expect(result.current.step).toEqual({ kind: "asking", error: "no way" }),
    );
    expect(result.current.busy).toBe(false);
    act(() => result.current.confirm());
    await waitFor(() => expect(result.current.step.kind).toBe("closed"));
    expect(run).toHaveBeenCalledTimes(2);
  });

  it("makes one request for a double confirm", async () => {
    let finish: () => void = () => undefined;
    const run = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    const { result } = renderHook(() => useConfirmFlow(run, say));
    act(() => result.current.ask());
    act(() => {
      result.current.confirm();
      result.current.confirm();
    });
    expect(run).toHaveBeenCalledTimes(1);
    expect(result.current.busy).toBe(true);
    act(() => finish());
    await waitFor(() => expect(result.current.step.kind).toBe("closed"));
  });

  it("stays locked after success: a late confirm sends nothing", async () => {
    const run = vi.fn(() => Promise.resolve());
    const { result } = renderHook(() => useConfirmFlow(run, say));
    act(() => result.current.ask());
    act(() => result.current.confirm());
    await waitFor(() => expect(result.current.step.kind).toBe("closed"));
    act(() => result.current.confirm());
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("asking again after a success unlocks it", async () => {
    const run = vi.fn(() => Promise.resolve());
    const { result } = renderHook(() => useConfirmFlow(run, say));
    act(() => result.current.ask());
    act(() => result.current.confirm());
    await waitFor(() => expect(result.current.step.kind).toBe("closed"));
    act(() => result.current.ask());
    act(() => result.current.confirm());
    expect(run).toHaveBeenCalledTimes(2);
  });
});
