import { describe, expect, it } from "vitest";
import { cursorPages } from "./cursor-pages";

describe("cursorPages", () => {
  it("starts without a cursor", () => {
    expect(cursorPages.initialPageParam).toBeUndefined();
  });

  it("asks for the next page with the cursor the last one gave", () => {
    expect(cursorPages.getNextPageParam({ next_cursor: "abc" })).toBe("abc");
  });

  it("asks for nothing after the last page", () => {
    expect(cursorPages.getNextPageParam({ next_cursor: null })).toBeUndefined();
  });
});
