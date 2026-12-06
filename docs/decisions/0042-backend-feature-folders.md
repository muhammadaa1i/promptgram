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
- Import rule: features may import `app.core` and other features;
  `app.core` imports no feature; no module import cycle. Session and
  guards load the `User`, so they live in `auth/`, not core.
  `tests/core/test_imports.py` walks `app/` with `ast` and fails on a
  break of either rule (no new dependency; import-linter was the
  alternative).
- Migrations: untouched. Models still register at app start through
  the routes that import them; `flask db check` stays clean.
- Known feature-level loops (no module cycle): posts and attachments
  read each other (post delete removes files, upload checks the post
  owner), and the feed in `posts/` reads likes, comments and
  attachments. A later SOLID pass moves the feed to its own read-side
  folder.
- Consequences: a feature can be read, changed or removed in one
  folder. The move itself changed no behaviour: same 402 tests, 100%
  coverage.
