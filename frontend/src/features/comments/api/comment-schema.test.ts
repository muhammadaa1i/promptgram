import { describe, expect, it } from "vitest";
import { commentSchema } from "./comment-schema";

const base = {
  id: 1,
  post_id: 5,
  author: { id: 2, username: "bo" },
  body: "Nice",
  created_at: "2026-12-06T10:00:00Z",
};

describe("commentSchema edited_at", () => {
  it("keeps the date of an edit", () => {
    const c = commentSchema.parse({
      ...base,
      edited_at: "2026-12-07T10:00:00Z",
    });
    expect(c.edited_at).toBe("2026-12-07T10:00:00Z");
  });

  it("reads null as never edited", () => {
    expect(
      commentSchema.parse({ ...base, edited_at: null }).edited_at,
    ).toBeNull();
  });

  it("reads a missing field (an older backend) as never edited", () => {
    expect(commentSchema.parse(base).edited_at).toBeNull();
  });
});
