import { describe, expect, it } from "vitest";
import { readQuery, searchPath } from "./search-query";

describe("readQuery", () => {
  it("says empty for nothing, null or only spaces", () => {
    expect(readQuery(null)).toEqual({ kind: "empty" });
    expect(readQuery("")).toEqual({ kind: "empty" });
    expect(readQuery("   ")).toEqual({ kind: "empty" });
  });

  it("says short below 2 characters, spaces not counted", () => {
    expect(readQuery("a")).toEqual({ kind: "short" });
    expect(readQuery("  a  ")).toEqual({ kind: "short" });
  });

  it("accepts 2 characters and trims the text", () => {
    expect(readQuery("ab")).toEqual({ kind: "ok", q: "ab" });
    expect(readQuery("  big prompt ")).toEqual({
      kind: "ok",
      q: "big prompt",
    });
  });

  it("counts a smiley as one character", () => {
    expect(readQuery("😀")).toEqual({ kind: "short" });
    expect(readQuery("😀😀")).toEqual({ kind: "ok", q: "😀😀" });
  });

  it("accepts 100 characters and refuses 101", () => {
    expect(readQuery("a".repeat(100)).kind).toBe("ok");
    expect(readQuery("a".repeat(101))).toEqual({ kind: "long" });
  });

  it("refuses a NUL character", () => {
    expect(readQuery("ab\u0000cd")).toEqual({ kind: "bad" });
  });

  it("keeps percent and underscore as they are", () => {
    expect(readQuery("50%_off")).toEqual({ kind: "ok", q: "50%_off" });
  });
});

describe("searchPath", () => {
  it("encodes the trimmed text", () => {
    expect(searchPath(" a&b c ")).toBe("/search?q=a%26b%20c");
  });

  it("is plain /search for nothing", () => {
    expect(searchPath("  ")).toBe("/search");
  });
});
