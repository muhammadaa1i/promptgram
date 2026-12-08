# Architecture

PromptGram runs as three containers in one Docker Compose project.
Every request enters through one door: the `WEB_PORT` of `web`
(11011 on the SPM server).

## Containers

| Container | Image / process      | Job                                   |
|-----------|----------------------|---------------------------------------|
| `web`     | nginx                | Serves the built React app; forwards  |
|           |                      | `/api/*` to `api:8000`                |
| `api`     | Flask under gunicorn | JSON API: login, CSRF, limits, rules  |
| `db`      | PostgreSQL 18        | All rows: users, posts, likes, ...    |

| Volume    | Mounted in          | Holds                                 |
|-----------|---------------------|---------------------------------------|
| `pgdata`  | `db`                | Database files                        |
| `uploads` | `api` at `/data/uploads` | Attached files, random names     |

- Only `web` publishes a port (`WEB_PORT`, 11011 on the server). `api`
  and `db` live on the private Compose network; the database is never
  reachable from outside.
- nginx sets `client_max_body_size 6m` (5 MB file + form overhead) and
  turns its own 413 for a bigger body into the api's JSON shape
  `{"error": {"code": "payload_too_large", "message": ...}}` (`error_page 413`).
  The api answers the same 413 for bodies over 5 MB + 64 KB.
- A deploy replaces containers, never volumes.

```
browser --:11011--> web (nginx) --/api/*--> api (gunicorn) --SQL--> db
                                             |
                                             +--files--> uploads volume
```

## Backend layout

```
backend/
  app/
    __init__.py      create_app() factory
    routes.py        registers every feature's blueprint + error handler
    core/            shared: settings (+ env reader, Flask keys),
                     extensions (db), Base, errors and their
                     handler, body, paging, cursor, FileStore port
                     (+ local disk store, storage), limits/ (rate
                     counting, write events), schemas/ (strict, text,
                     time)
    auth/            register, authenticate (+ throttle), lookup,
                     session, csrf_token, bodies, guards, User
    posts/           post writes (service), lookup, limit, Post
    attachments/     upload/delete use cases, media files, type
                     sniffing, lookup, limit, Attachment
    likes/           like/unlike use cases, Like
    comments/        add/delete/list use cases, listing, lookup,
                     Comment
    feed/            read side: post views with counts (views), pages
    users/           public profiles, a member's posts
    health/          /api/health
    http/            HTTP composition layer: post routes and their
                     use cases (imports any feature, imported by none)
  migrations/        Alembic versions, one change per migration
  tests/             pytest, same folders as app/; refuses any db
                     not ending in _test; use_cases/ = db-free
                     order tests, support/ = shared helpers
```

Each feature folder holds its `routes.py` (HTTP only), one module per
use case (e.g. `comments/add_post_comment.py`), `service.py` (writes),
`lookup.py` (find, owner check), `limit.py` (write rate), read
queries, `presenters.py`, `schemas.py` (pydantic) and `models.py`
(tables); a file splits further when a job grows. Import rule (ADR
0042): features may import `app.core` and other features but form a
DAG; `app.core` imports no feature; only `app/routes.py` imports
`app/http/`; no module import cycle. `tests/core/test_imports.py`
checks all four.

## Layer rules

| Layer        | May call              | Never                               |
|--------------|-----------------------|-------------------------------------|
| `routes`     | one use case, presen- | queries, business rules             |
|              | ters, schemas         |                                     |
| use case     | services, in the      | `request`, HTTP status              |
|              | guard order below     |                                     |
| `service`    | models, other svc     | `request`, `session`, HTTP status   |
| `presenters` | schemas               | queries, `request`                  |
| `models`     | SQLAlchemy            | Flask, schemas                      |
| `schemas`    | pydantic              | models, db                          |

A use case is a module named for what the member does
(`comments/add_post_comment.py`, `http/posts/publish_post.py`). A
route that is a single call (`/auth/me`, `/auth/logout`, a profile)
calls it directly. File bytes go
through the `FileStore` port (`core/file_store.py`; `core/storage.py`
returns the one `create_app` installed).

- Services raise domain errors (`NotFoundError`, `ForbiddenError`,
  `ConflictError`, `RateLimitedError`, ...; `core/errors.py`); one
  handler in `core/error_handlers.py` maps them to `{code, message}`
  and a status (see `api.md`).
- One request = one database transaction, committed by the service.
- Files are written after validation and deleted after the row
  delete commits (orphans are cleaned, never dangling rows).

## Guard order

Every route that changes data runs its checks in one fixed order:

1. CSRF token (403 `csrf_failed`)
2. Logged in (401 `unauthorized`)
3. Rate limit (429 `rate_limited`)
4. Target found (404 `not_found`)
5. Caller owns it (403 `forbidden`)
6. Body valid (422 `validation_error`, or a rule code)

Steps 1-2 are decorators in `auth/guards.py`; steps 3-6 run in that
order inside the route's use case (e.g. `http/posts/edit_own_post.py`),
and a db-free unit test per use case (`tests/use_cases/`) pins the
order. Read-only routes skip step 1 and 3.

## One request end to end: publishing a post

1. **Browser sends.** The page checks the fields, then sends
   `POST /api/v1/posts` with the session cookie and `X-CSRFToken`.
2. **nginx forwards.** Anything under `/api` goes to `api`; everything
   else is the app's own files.
3. **API guards first.** CSRF valid? Logged in? Under 10 posts this
   minute? Body passes its schema? Else 403 / 401 / 429 / 422.
4. **Saved.** The route calls `http/posts/publish_post.py`, which runs
   `posts/service.py` (`posts/models.py` writes one row) and reads the
   post back through `feed/views.py`. The answer is `201` with the
   new post.
5. **Files, one by one.** Each file is its own
   `POST /api/v1/posts/{id}/attachments`. The server reads the real
   type from the bytes, then stores it on the `uploads` volume.
6. **Feed refreshes.** TanStack Query refetches `GET /api/v1/posts`;
   the new post appears at the top.

## Configuration (env)

| Variable          | Required | Meaning                                 |
|-------------------|----------|-----------------------------------------|
| `SECRET_KEY`      | yes      | Signs the session cookie, >= 32 chars   |
| `DATABASE_URL`    | yes      | `postgresql+psycopg://...`              |
| `UPLOAD_DIR`      | no       | Default `/data/uploads`                 |
| `SESSION_COOKIE_SECURE` | no | `true` when served over HTTPS     |
| `MAX_UPLOAD_MB`   | no       | Attachment limit 1-5, default 5         |
| `LOG_LEVEL`       | no       | DEBUG/INFO/WARNING/ERROR, default INFO  |
| `COMMIT_SHA`      | no       | Commit sha, `version` in `/api/health`  |
| `PROXY_HOPS`      | no       | `1` behind nginx (client IP), default 0 |
| `REGISTER_LIMIT_PER_MINUTE` | no | Registers per IP a minute, 1-1000, default 5 |

The app refuses to start when a required variable is missing or a
value is bad: `import wsgi` exits 1, and gunicorn in the container
exits 3 (its worker could not boot). The message names the variable,
never its value. Numbers take ASCII digits only (`²` is refused).
`MAX_UPLOAD_MB` stops at 5 because the attachments table checks it.
`REGISTER_LIMIT_PER_MINUTE` stays at the spec's 5 in prod; only
`deploy/compose.e2e.yaml` raises it, because every e2e test registers
from the same IP.
