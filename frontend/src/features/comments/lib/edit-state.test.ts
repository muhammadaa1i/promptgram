import { describe, expect, it } from "vitest";
import { canSaveEdit } from "./edit-state";

describe("canSaveEdit", () => {
  it("allows a different text", () => {
    expect(canSaveEdit("Better", "Nice")).toBe(true);
  });

  it("refuses the same text", () => {
    expect(canSaveEdit("Nice", "Nice")).toBe(false);
  });

  it("refuses the same text with spaces around it", () => {
    expect(canSaveEdit("  Nice \n", "Nice")).toBe(false);
  });

  it("refuses an empty or blank text", () => {
    expect(canSaveEdit("", "Nice")).toBe(false);
    expect(canSaveEdit(" \n ", "Nice")).toBe(false);
  });

  it("counts a change inside the text", () => {
    expect(canSaveEdit("Nice  one", "Nice one")).toBe(true);
  });
});
