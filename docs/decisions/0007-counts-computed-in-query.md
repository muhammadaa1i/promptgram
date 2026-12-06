# 0007 Like and comment counts computed, never stored

- Status: accepted, 2026-12-06
- Context: cards show like and comment counts.
- Decision: the feed query counts rows with subqueries and adds
  `liked_by_me` with `EXISTS`; attachments load in one extra query for
  the whole page.
- Why: a stored counter must be kept in sync on every like, unlike,
  comment and delete, and drifts under races. Counting indexed rows
  for 20 posts is cheap at this size.
- Consequences: if the feed gets slow at large scale, add counters
  then, with tests that compare them to real rows.
