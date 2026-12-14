import { request, requestVoid } from "@/shared/api/client";
import { commentPageSchema, commentSchema } from "./comment-schema";
import type { Comment, CommentPage } from "./comment-schema";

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

/** Add a comment; the answer is the stored one (trimmed, with its id). */
export function addComment(postId: number, body: string): Promise<Comment> {
  return request("POST", `/posts/${postId}/comments`, commentSchema, {
    body: { body },
  });
}

/** Change the text of a comment; the answer is the stored one (trimmed,
 *  with `edited_at` set). Only the author may. */
export function updateComment(id: number, body: string): Promise<Comment> {
  return request("PATCH", `/comments/${id}`, commentSchema, {
    body: { body },
  });
}

/** Only the author may delete a comment. */
export function deleteComment(id: number): Promise<void> {
  return requestVoid("DELETE", `/comments/${id}`);
}
