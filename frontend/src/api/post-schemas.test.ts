import { describe, expect, it } from "vitest";
import { postPageSchema, postSchema, profileSchema } from "@/api/post-schemas";
import { makePage, makePost } from "@/test/post-fixtures";

describe("post schemas", () => {
  it("parses a post, with null notes and edited_at", () => {
    expect(postSchema.parse(makePost())).toEqual(makePost());
  });

  it("parses a post with notes, an edit time and an attachment", () => {
    const post = makePost({
      notes: "temp 0.2",
      edited_at: "2026-12-07T08:00:00Z",
      attachments: [
        {
          id: 3,
          post_id: 1,
          kind: "image",
          content_type: "image/png",
          original_name: "a.png",
          size_bytes: 10,
          url: "/api/v1/media/3",
          created_at: "2026-12-06T10:00:00Z",
        },
      ],
    });
    expect(postSchema.parse(post)).toEqual(post);
  });

  it("rejects a wrong shape", () => {
    expect(postSchema.safeParse({ ...makePost(), id: "1" }).success).toBe(
      false,
    );
    expect(postSchema.safeParse({ ...makePost(), author: null }).success).toBe(
      false,
    );
    const noTitle: Record<string, unknown> = { ...makePost() };
    delete noTitle["title"];
    expect(postSchema.safeParse(noTitle).success).toBe(false);
  });

  it("parses a page with and without a next cursor", () => {
    expect(
      postPageSchema.parse(makePage([makePost()], "abc")).next_cursor,
    ).toBe("abc");
    expect(postPageSchema.parse(makePage([])).next_cursor).toBeNull();
    expect(postPageSchema.safeParse({ items: [] }).success).toBe(false);
  });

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
