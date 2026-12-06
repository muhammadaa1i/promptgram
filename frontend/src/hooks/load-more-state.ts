export type LoadMoreState = "idle" | "loading" | "failed";

interface PagedQuery {
  isFetchingNextPage: boolean;
  isFetchNextPageError: boolean;
}

/** What the Load more button shows: a page on its way disables it, a page
 *  that failed turns it into "Try again" (the loaded posts stay). */
export function loadMoreState(query: PagedQuery): LoadMoreState {
  if (query.isFetchingNextPage) return "loading";
  return query.isFetchNextPageError ? "failed" : "idle";
}
