import { useInfiniteQuery } from "@tanstack/react-query";
import { searchKey } from "@/shared/hooks/query-keys";
import { cursorPages } from "@/shared/lib/cursor-pages";
import { searchPosts } from "../api/search";

/** Pages of 20 results by cursor for a query that is fit to send. */
export function useSearchPosts(q: string) {
  return useInfiniteQuery({
    queryKey: searchKey(q),
    ...cursorPages,
    queryFn: ({ pageParam, signal }) => searchPosts(q, pageParam, signal),
  });
}
