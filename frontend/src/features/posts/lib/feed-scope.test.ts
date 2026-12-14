import { describe, expect, it } from "vitest";
import { readFeedScope } from "./feed-scope";

describe("readFeedScope", () => {
  it("reads the following tab", () => {
    expect(readFeedScope("following")).toBe("following");
  });

  it("is everyone's posts for nothing or anything else", () => {
    expect(readFeedScope(null)).toBe("all");
    expect(readFeedScope("")).toBe("all");
    expect(readFeedScope("Following")).toBe("all");
    expect(readFeedScope("1")).toBe("all");
  });
});
