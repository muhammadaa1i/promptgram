import { describe, expect, it } from "vitest";
import { buildUrl } from "./build-url";

describe("buildUrl", () => {
  it("adds the API prefix and no query string", () => {
    expect(buildUrl("/posts", undefined)).toBe("/api/v1/posts");
    expect(buildUrl("/posts", {})).toBe("/api/v1/posts");
  });

  it("skips undefined values and writes numbers as text", () => {
    expect(buildUrl("/posts", { cursor: undefined, limit: 20 })).toBe(
      "/api/v1/posts?limit=20",
    );
  });

  it("encodes special characters", () => {
    expect(buildUrl("/posts", { q: "a&b c é" })).toBe(
      "/api/v1/posts?q=a%26b+c+%C3%A9",
    );
  });

  it("keeps a zero and an empty string (they are values)", () => {
    expect(buildUrl("/x", { a: 0, b: "" })).toBe("/api/v1/x?a=0&b=");
  });
});
