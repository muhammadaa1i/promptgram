# 0040 Rate limits count write events

- Status: accepted, 2026-12-06. Supersedes 0004.
- Context: 0004 counted the member's surviving rows. Items can be
  hard-deleted, so delete + repost got past the limit: 30 comments,
  delete them, 30 more in the same minute.
- Decision: a `write_events` table (user, kind, time). Each create adds
  one event in the same transaction as the item; the limit counts the
  member's events of that kind in the last 60 seconds, under the same
  per-member advisory lock. Deleting the item leaves its event, so it
  never refunds. The same insert removes this member's expired events
  of that kind through the `(user_id, kind, created_at)` index, so the
  table stays small without a cleanup job.
- Scope: comments (30/min, P5), posts (10/min) and uploads (20/min,
  P6). All three count write events of their kind; the upload event
  belongs to the uploader (always the post's author). A rejected
  request (422, 404, or the 429 itself) records no event, so a blocked
  member does not extend their own block. Migration 0008 dropped the
  comments `(author_id, created_at)` index the old count used.
- Why not soft delete: every list and count would need a filter, and
  deleted text and files would stay stored.
- Consequences: one extra small insert per create. Still no Redis and
  still correct across workers and restarts.
