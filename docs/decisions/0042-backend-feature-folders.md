# 0042 Backend feature folders

- Status: accepted, 2026-12-06.
- Context: `backend/app` was split by layer (`api/`, `services/`,
  `models/`, `schemas/`). One feature, say attachments, lived in seven
  files across four folders, and nothing said which pieces were shared
  and which belonged to one feature.
- Decision: one folder per feature (`auth`, `posts`, `attachments`,
  `likes`, `comments`, `users`, `health`), each with its own
  `routes.py`, `service.py`, `schemas.py` and `models.py`, split
  further when a job grows. Shared pieces live in `app/core/` (config,
  db, `Base`, errors and their handler, body, paging, cursor, storage,
  write limits, shared schemas). `app/routes.py` registers the
  blueprints, so it sits outside core. Tests use the same folders.
- Import rule: features may import `app.core` and other features, as
  long as features form a DAG (no feature imports one that imports it
  back); `app.core` imports no feature; no module import cycle.
  Session and guards load the `User`, so they live in `auth/`, not
  core. `tests/core/test_imports.py` walks `app/` with `ast` and fails
  on a break of any rule (no new dependency; import-linter was the
  alternative).
- `app/http/` is the HTTP composition layer: it may import any
  feature, and nothing imports it but `app/routes.py`. Only routes
  that would close a loop live there; every other feature keeps its
  routes in its own folder. Today that is `http/posts/`: post create
  and edit answer with the feed's view of the post, and post delete
  removes the attachment files.
- Migrations: untouched. Models still register at app start through
  the routes that import them; `flask db check` stays clean.
- Feature loops of the first move (posts and attachments read each
  other; the feed in `posts/` read likes, comments and attachments)
  were removed in SOLID S2: the read side moved to `app/feed/`, the
  post routes to `app/http/posts/`, and each feature got its own
  presenters. The feature DAG is now checked by the import test.
- Consequences: a feature can be read, changed or removed in one
  folder. The move itself changed no behaviour: same 402 tests, 100%
  coverage.
