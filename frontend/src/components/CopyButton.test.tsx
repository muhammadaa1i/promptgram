import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createRef } from "react";
import { CopyButton } from "@/components/CopyButton";

const PROMPT = "Line one\n\n  indented";

function setup() {
  const target = createRef<HTMLDivElement>();
  render(
    <>
      <div ref={target}>{PROMPT}</div>
      <CopyButton text={PROMPT} target={target} />
    </>,
  );
  return userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
}

function secureClipboard(writeText: () => Promise<void>) {
  vi.stubGlobal("isSecureContext", true);
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText },
    configurable: true,
  });
}

function execCommand(result: boolean) {
  Object.defineProperty(document, "execCommand", {
    value: vi.fn(() => result),
    configurable: true,
  });
}

beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, "clipboard");
  Reflect.deleteProperty(document, "execCommand");
  window.getSelection()?.removeAllRanges();
});

const status = () => screen.getByRole("status");

describe("CopyButton", () => {
  it("says Copied for 2 seconds after a copy", async () => {
    secureClipboard(() => Promise.resolve());
    const user = setup();
    expect(status()).toBeEmptyDOMElement();
    await user.click(screen.getByRole("button", { name: "Copy prompt" }));
    expect(status()).toHaveTextContent("Copied");
    await act(() => vi.advanceTimersByTimeAsync(1900));
    expect(status()).toHaveTextContent("Copied");
    await act(() => vi.advanceTimersByTimeAsync(200));
    expect(status()).toBeEmptyDOMElement();
  });

  it("copies on plain HTTP through the fallback", async () => {
    vi.stubGlobal("isSecureContext", false);
    execCommand(true);
    const user = setup();
    await user.click(screen.getByRole("button", { name: "Copy prompt" }));
    await waitFor(() => expect(status()).toHaveTextContent("Copied"));
  });

  it("selects the prompt and asks for Ctrl+C when nothing works", async () => {
    vi.stubGlobal("isSecureContext", false);
    execCommand(false);
    const user = setup();
    await user.click(screen.getByRole("button", { name: "Copy prompt" }));
    await waitFor(() => expect(status()).toHaveTextContent("Press Ctrl+C"));
    expect(window.getSelection()?.toString()).toBe(PROMPT);
  });

  it("stops its timer when it goes away", async () => {
    secureClipboard(() => Promise.resolve());
    const target = createRef<HTMLDivElement>();
    const { unmount } = render(<CopyButton text={PROMPT} target={target} />);
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const before = vi.getTimerCount();
    await user.click(screen.getByRole("button", { name: "Copy prompt" }));
    expect(vi.getTimerCount()).toBeGreaterThan(before);
    unmount();
    expect(vi.getTimerCount()).toBe(before);
  });
});
