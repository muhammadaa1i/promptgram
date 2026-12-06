import { request } from "@/shared/api/client";
import { commentPageSchema } from "./comment-schema";
import type { CommentPage } from "./comment-schema";

/** Comments of a post, oldest first, 20 per page by cursor. */
export function listComments(
  postId: number,
  cursor?: string,
  signal?: AbortSignal,
): Promise<CommentPage> {
  return request("GET", `/posts/${postId}/comments`, commentPageSchema, {
    query: { cursor },
    ...(signal ? { signal } : {}),
  });
}
