import { useInfiniteQuery } from "@tanstack/react-query";
import { savedKey } from "@/shared/hooks/query-keys";
import { cursorPages } from "@/shared/lib/cursor-pages";
import { listSavedPosts } from "../api/saved";

/** The member's saved posts, by cursor. `enabled` keeps it quiet until the
 *  Saved tab is opened. */
export function useSavedPosts(enabled: boolean) {
  return useInfiniteQuery({
    queryKey: savedKey,
    ...cursorPages,
    enabled,
    queryFn: ({ pageParam, signal }) => listSavedPosts(pageParam, signal),
  });
}
