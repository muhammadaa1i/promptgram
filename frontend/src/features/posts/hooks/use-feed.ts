import { useInfiniteQuery } from "@tanstack/react-query";
import { listPosts } from "../api/posts";
import { feedKey } from "@/shared/hooks/query-keys";
import { cursorPages } from "@/shared/lib/cursor-pages";

/** Pages of 20 by cursor; `hasNextPage` is false on the last one. */
export function useFeed() {
  return useInfiniteQuery({
    queryKey: feedKey,
    ...cursorPages,
    queryFn: ({ pageParam, signal }) => listPosts(pageParam, signal),
  });
}
