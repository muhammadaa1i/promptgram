import { describe, expect, it } from "vitest";
import { postPageSchema, postSchema } from "./post-schemas";
import { makePage, makePost } from "@/test/post-fixtures";

describe("post schemas", () => {
  it("parses a post, with no description and not edited", () => {
    expect(postSchema.parse(makePost())).toEqual(makePost());
  });

  it("reads a missing bookmarked_by_me (an older backend) as not saved", () => {
    const older: Record<string, unknown> = { ...makePost() };
    delete older["bookmarked_by_me"];
    expect(postSchema.parse(older).bookmarked_by_me).toBe(false);
  });

  it("parses a post with a description, an edit and an attachment", () => {
    const post = makePost({
      description: "temp 0.2",
      edited: true,
      updated_at: "2026-12-07T08:00:00Z",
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

  it("parses a post without a model", () => {
    const post = makePost({ model: null });
    expect(postSchema.parse(post).model).toBeNull();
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
});
