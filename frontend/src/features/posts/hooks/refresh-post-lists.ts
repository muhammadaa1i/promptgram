import type { QueryClient } from "@tanstack/react-query";
import {
  feedKey,
  searchRoot,
  userKey,
  userPostsKey,
} from "@/shared/hooks/query-keys";

/** After a post is created, edited or deleted: the feed, the author's list
 *  and the author's post count are stale. (docs/frontend.md, section 4) */
export function refreshPostLists(
  queryClient: QueryClient,
  author: string,
): Promise<void> {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: feedKey }),
    queryClient.invalidateQueries({ queryKey: searchRoot }),
    queryClient.invalidateQueries({ queryKey: userPostsKey(author) }),
    queryClient.invalidateQueries({ queryKey: userKey(author), exact: true }),
  ]).then(() => undefined);
}
