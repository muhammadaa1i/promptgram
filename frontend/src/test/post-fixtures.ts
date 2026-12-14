import type { Attachment } from "@/features/attachments/api/attachment-schema";
import type { Post, PostPage } from "@/features/posts/api/post-schemas";

/** A post as docs/api.md sends it; override what a test cares about. */
export function makePost(over: Partial<Post> = {}): Post {
  return {
    id: 1,
    author: { id: 1, username: "anna" },
    title: "Summarise a paper",
    prompt: "Summarise the text below in 3 bullets.\n\n  Keep names.",
    model: "gpt-4o",
    description: null,
    created_at: "2026-12-06T10:00:00Z",
    edited: false,
    updated_at: "2026-12-06T10:00:00Z",
    like_count: 0,
    comment_count: 0,
    liked_by_me: false,
    bookmarked_by_me: false,
    attachments: [],
    ...over,
  };
}

export function makePage(
  items: Post[],
  next_cursor: string | null = null,
): PostPage {
  return { items, next_cursor };
}

/** An attachment as docs/api.md sends it (an image by default). */
export function makeAttachment(over: Partial<Attachment> = {}): Attachment {
  return {
    id: 1,
    post_id: 1,
    kind: "image",
    content_type: "image/png",
    original_name: "diagram.png",
    size_bytes: 2048,
    url: "/api/v1/media/1",
    created_at: "2026-12-06T10:05:00Z",
    ...over,
  };
}
