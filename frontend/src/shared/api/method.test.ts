import { describe, expect, it } from "vitest";
import { isWrite } from "./method";

describe("isWrite", () => {
  it.each(["POST", "PUT", "PATCH", "DELETE"] as const)("%s is a write", (m) => {
    expect(isWrite(m)).toBe(true);
  });

  it("GET is a read", () => {
    expect(isWrite("GET")).toBe(false);
  });
});
