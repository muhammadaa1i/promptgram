import { loadMoreState } from "../lib/load-more-state";
import { LoadMoreButton } from "./LoadMoreButton";

interface PagedQuery {
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  isFetchNextPageError: boolean;
  fetchNextPage: (options: { cancelRefetch: boolean }) => unknown;
}

/** "Load more" under a cursor list, only while the server has more. */
export function MorePages({
  query,
  what,
}: {
  query: PagedQuery;
  /** What the list holds, for the failure text. */
  what?: string;
}) {
  if (!query.hasNextPage) return null;
  return (
    <LoadMoreButton
      state={loadMoreState(query)}
      // a second click while a page is on its way must not restart it
      onClick={() => void query.fetchNextPage({ cancelRefetch: false })}
      {...(what ? { what } : {})}
    />
  );
}
