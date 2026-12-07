// no `as`: a typed constant gives the page param its type
const firstPage: string | undefined = undefined;

/** The paging part of a cursor list (docs/api.md, "Pagination"): start with
 *  no cursor, follow `next_cursor`, stop when the server gives none. Spread
 *  into `useInfiniteQuery` next to the key and the fetch. */
export const cursorPages = {
  initialPageParam: firstPage,
  getNextPageParam: (last: { next_cursor: string | null }) =>
    last.next_cursor ?? undefined,
};
