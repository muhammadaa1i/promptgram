import { useInfiniteQuery } from "@tanstack/react-query";
import { commentsKey } from "@/shared/hooks/query-keys";
import { cursorPages } from "@/shared/lib/cursor-pages";
import { listComments } from "../api/comments";

/** Pages of 20 by cursor, oldest first; the last page has no cursor. */
export function useComments(postId: number) {
  return useInfiniteQuery({
    queryKey: commentsKey(postId),
    ...cursorPages,
    queryFn: ({ pageParam, signal }) => listComments(postId, pageParam, signal),
  });
}
