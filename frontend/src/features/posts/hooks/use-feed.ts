import { useInfiniteQuery } from "@tanstack/react-query";
import { listPosts } from "../api/posts";
import { feedKey, followingFeedKey } from "@/shared/hooks/query-keys";
import { cursorPages } from "@/shared/lib/cursor-pages";
import type { FeedScope } from "../lib/feed-scope";

/** Pages of 20 by cursor; `hasNextPage` is false on the last one. The
 *  Following feed has its own cache entry, under the feed's key. */
export function useFeed(scope: FeedScope = "all") {
  const following = scope === "following";
  return useInfiniteQuery({
    queryKey: following ? followingFeedKey : feedKey,
    ...cursorPages,
    queryFn: ({ pageParam, signal }) => listPosts(pageParam, signal, following),
  });
}
