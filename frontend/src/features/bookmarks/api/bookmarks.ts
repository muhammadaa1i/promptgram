import { request } from "@/shared/api/client";
import { bookmarkAnswerSchema } from "./bookmark-answer-schema";
import type { BookmarkAnswer } from "./bookmark-answer-schema";

/** Save a post. Idempotent: saving twice gives the same answer. */
export function putBookmark(id: number): Promise<BookmarkAnswer> {
  return request("PUT", `/posts/${id}/bookmark`, bookmarkAnswerSchema);
}

/** Take the post out of the saved ones. Idempotent too. */
export function deleteBookmark(id: number): Promise<BookmarkAnswer> {
  return request("DELETE", `/posts/${id}/bookmark`, bookmarkAnswerSchema);
}
