import { afterEach, describe, expect, it, vi } from "vitest";
import { copyText } from "@/lib/copy-text";

function stubClipboard(writeText: (text: string) => Promise<void>) {
  vi.stubGlobal("isSecureContext", true);
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText },
    configurable: true,
  });
}

function stubExecCommand(result: boolean | Error) {
  const exec = vi.fn((command: string) => {
    if (result instanceof Error) throw result;
    void command;
    return result;
  });
  Object.defineProperty(document, "execCommand", {
    value: exec,
    configurable: true,
  });
  return exec;
}

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, "clipboard");
  Reflect.deleteProperty(document, "execCommand");
  document.body.replaceChildren();
});

describe("copyText", () => {
  it("uses the clipboard API in a secure context", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    stubClipboard(writeText);
    const exec = stubExecCommand(true);
    await expect(copyText("a\n  b")).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith("a\n  b");
    expect(exec).not.toHaveBeenCalled();
  });

  it("falls back to a hidden textarea on plain HTTP", async () => {
    vi.stubGlobal("isSecureContext", false);
    let copied = "";
    const exec = stubExecCommand(true);
    exec.mockImplementation(() => {
      copied = document.querySelector("textarea")?.value ?? "";
      return true;
    });
    await expect(copyText("a\n  b")).resolves.toBe(true);
    expect(exec).toHaveBeenCalledWith("copy");
    expect(copied).toBe("a\n  b");
    expect(document.querySelector("textarea")).toBeNull();
  });

  it("falls back when the clipboard API refuses", async () => {
    stubClipboard(() => Promise.reject(new Error("denied")));
    const exec = stubExecCommand(true);
    await expect(copyText("x")).resolves.toBe(true);
    expect(exec).toHaveBeenCalledOnce();
  });

  it("gives false when nothing can copy, and cleans up", async () => {
    vi.stubGlobal("isSecureContext", false);
    stubExecCommand(false);
    await expect(copyText("x")).resolves.toBe(false);
    expect(document.querySelector("textarea")).toBeNull();
  });

  it("gives false when execCommand throws", async () => {
    vi.stubGlobal("isSecureContext", false);
    stubExecCommand(new Error("no"));
    await expect(copyText("x")).resolves.toBe(false);
    expect(document.querySelector("textarea")).toBeNull();
  });

  it("puts the focus back where it was", async () => {
    vi.stubGlobal("isSecureContext", false);
    stubExecCommand(true);
    const button = document.createElement("button");
    document.body.append(button);
    button.focus();
    await copyText("x");
    expect(document.activeElement).toBe(button);
  });
});
