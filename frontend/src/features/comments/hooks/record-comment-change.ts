import type { QueryClient } from "@tanstack/react-query";
import { commentsKey, postKey } from "@/shared/hooks/query-keys";
import { markPostListsStale, patchPost } from "@/shared/lib/post-cache";
import type { Comment } from "../api/comment-schema";
import {
  appendToLastPage,
  withReplacedComment,
  withoutComment,
} from "../lib/comment-cache";
import type { CommentPages } from "../lib/comment-cache";

/** Keep the caches true after the server changed the comments of a post:
 *  the count moves everywhere at once, the post is read again (the truth),
 *  and the feed and profile lists refetch on their next visit. */
function countChanged(
  queryClient: QueryClient,
  postId: number,
  step: 1 | -1,
): void {
  patchPost(queryClient, postId, (post) => ({
    comment_count: Math.max(0, post.comment_count + step),
  }));
  void queryClient.invalidateQueries({ queryKey: postKey(postId) });
  void markPostListsStale(queryClient);
}

/** "shown": the comment is in the list (or the list is not loaded yet);
 *  "later": it belongs on a page that is not loaded. */
export function recordAdded(
  queryClient: QueryClient,
  postId: number,
  comment: Comment,
): "shown" | "later" {
  let shown = true;
  queryClient.setQueryData<CommentPages>(commentsKey(postId), (old) => {
    if (!old) return old;
    const result = appendToLastPage(old, comment);
    shown = result.shown;
    return result.data;
  });
  countChanged(queryClient, postId, 1);
  return shown ? "shown" : "later";
}

export function recordRemoved(
  queryClient: QueryClient,
  postId: number,
  commentId: number,
): void {
  queryClient.setQueryData<CommentPages>(commentsKey(postId), (old) =>
    old ? withoutComment(old, commentId) : old,
  );
  countChanged(queryClient, postId, -1);
}

/** The server saved a new text: the stored comment replaces the cached one.
 *  The count does not move, so the posts are left alone. */
export function recordEdited(
  queryClient: QueryClient,
  postId: number,
  comment: Comment,
): void {
  queryClient.setQueryData<CommentPages>(commentsKey(postId), (old) =>
    old ? withReplacedComment(old, comment) : old,
  );
}
