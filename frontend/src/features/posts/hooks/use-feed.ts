import { useInfiniteQuery } from "@tanstack/react-query";
import { listPosts } from "../api/posts";
import { feedKey } from "@/shared/hooks/query-keys";

/** Pages of 20 by cursor; `hasNextPage` is false on the last one. */
export function useFeed() {
  return useInfiniteQuery({
    queryKey: feedKey,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) => listPosts(pageParam, signal),
    getNextPageParam: (last) => last.next_cursor ?? undefined,
  });
}
