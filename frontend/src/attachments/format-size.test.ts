import { describe, expect, it } from "vitest";
import { formatSize } from "@/attachments/format-size";

describe("formatSize", () => {
  it.each([
    [0, "0 B"],
    [1, "1 B"],
    [1023, "1023 B"],
    [1024, "1 KB"],
    [1536, "1.5 KB"],
    [1234567, "1.2 MB"],
    [5 * 1024 * 1024, "5 MB"],
    [-5, "0 B"],
    [Number.NaN, "0 B"],
  ])("%s -> %s", (bytes, text) => {
    expect(formatSize(bytes)).toBe(text);
  });
});
