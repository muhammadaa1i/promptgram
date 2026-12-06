# 0004 Rate limits counted from real rows

- Status: superseded by 0040 (comments now; posts and uploads in P6)
- Context: 10 posts, 20 uploads, 30 comments per member per minute.
  gunicorn runs several workers; the stack has no Redis.
- Decision: before inserting, count the member's rows created in the
  last 60 seconds (indexed by author and time); at the limit -> 429
  with `Retry-After`.
- Why: correct across workers and restarts, no new service, the data
  is already there. In-memory limiters count per worker.
- Consequences: a member who deletes items can create a few more in
  the same minute; the net content still stays under the limit.
  Accepted.
