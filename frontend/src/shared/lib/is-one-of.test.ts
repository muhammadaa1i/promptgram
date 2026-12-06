import { describe, expect, it } from "vitest";
import { isOneOf } from "./is-one-of";

describe("isOneOf", () => {
  const isColor = isOneOf(["red", "green"]);

  it("accepts a name on the list", () => {
    expect(isColor("red")).toBe(true);
    expect(isColor("green")).toBe(true);
  });

  it("rejects other names, case included, and null", () => {
    expect(isColor("blue")).toBe(false);
    expect(isColor("Red")).toBe(false);
    expect(isColor(null)).toBe(false);
  });
});
