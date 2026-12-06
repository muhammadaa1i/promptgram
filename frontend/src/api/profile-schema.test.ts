import { describe, expect, it } from "vitest";
import { profileSchema } from "@/api/profile-schema";

describe("profile schema", () => {
  it("parses a profile", () => {
    const p = {
      username: "anna",
      created_at: "2026-12-06T10:00:00Z",
      post_count: 2,
    };
    expect(profileSchema.parse(p)).toEqual(p);
    expect(profileSchema.safeParse({ ...p, post_count: "2" }).success).toBe(
      false,
    );
  });
});
