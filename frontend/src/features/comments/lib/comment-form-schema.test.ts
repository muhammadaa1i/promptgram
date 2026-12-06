import { describe, expect, it } from "vitest";
import { commentFormSchema } from "./comment-form-schema";

const check = (body: string) => commentFormSchema.safeParse({ body });

describe("commentFormSchema", () => {
  it("accepts one character and 1000, trimmed", () => {
    expect(check("a").success).toBe(true);
    expect(check("a".repeat(1000)).success).toBe(true);
    expect(check(`  ${"a".repeat(1000)}  `).success).toBe(true);
  });

  it("rejects blank and 1001 characters", () => {
    expect(check("   ").success).toBe(false);
    expect(check("a".repeat(1001)).success).toBe(false);
  });

  it("rejects a NUL character", () => {
    expect(check("a\u0000").success).toBe(false);
  });

  it("keeps the text as typed", () => {
    expect(commentFormSchema.parse({ body: " hi\n" })).toEqual({
      body: " hi\n",
    });
  });
});
