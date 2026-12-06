# 0005 Keyset cursors for every list

- Status: accepted, 2026-12-06
- Context: feed, profile posts and comments are paged 20 at a time
  while new rows keep arriving.
- Decision: the cursor is base64url JSON of the last item's
  `(created_at, id)`; the query uses a row comparison and asks for 21
  rows to know if more exist.
- Why: no duplicates or gaps when posts are added or deleted between
  pages; fast with the `(created_at, id)` index. OFFSET has both
  problems.
- Consequences: no "jump to page N"; a bad cursor is a 422 with
  `field: cursor`.
