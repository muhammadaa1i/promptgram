# API

All paths start with `/api/v1`, except `GET /api/health`.
The React app is the only client. Field limits come from
`requirements.md`.

## Rules for every endpoint

- JSON in and out, `snake_case` keys, times in ISO 8601 UTC
  (`2026-12-06T10:00:00Z`), ids are integers.
- Errors always look like `{"code": "...", "message": "..."}`, plus
  `"field": "<name>"` on 409 and 422 so the form can mark the input.
- Unknown keys in a body are rejected (422). A body that is not a JSON
  object (bad JSON, an array) -> 422 with `field` `body`. A NUL
  character in any text field -> 422.
- Lists return `{"items": [...], "next_cursor": "..." | null}`,
  20 items per page. Pass `?cursor=<next_cursor>` for the next page.
- Every request that changes data (POST, PUT, PATCH, DELETE) sends the
  header `X-CSRF-Token` with the token from `GET /auth/csrf`.
- Checks run in this order: CSRF, login, limit, found, owner, body.
  The first failing check decides the answer.
- Who may call: **Anyone** = no login needed; **Member** = logged in;
  **Author** = the member who created the post or comment.

## Error codes (stable; the client may switch on them)

| Status | `code`                | `field` | When                         |
|--------|-----------------------|---------|------------------------------|
| 400    | `validation_error`    | -       | Request Flask can't parse    |
| 401    | `unauthorized`        | -       | No valid session             |
| 401    | `invalid_credentials` | -       | Login failed, one message    |
| 403    | `csrf_failed`         | -       | `X-CSRF-Token` missing/wrong |
| 403    | `forbidden`           | -       | Caller is not the author     |
| 404    | `not_found`           | -       | Unknown id, username, route  |
| 405    | `method_not_allowed`  | -       | Route exists, method doesn't |
| 409    | `conflict`            | yes     | Username or email taken      |
| 413    | `payload_too_large`   | -       | JSON > 1 MB, upload > limit  |
| 422    | `validation_error`    | yes     | Body, query, file or cursor  |
| 429    | `rate_limited`        | -       | Limit hit; `Retry-After` set |
| 4xx    | `bad_request`         | -       | Any other client error       |
| 500    | `internal_error`      | -       | Bug; details in server log   |

422 `field` values for files: `file` (missing, empty, two files, no
name or a name over 255 chars, over `MAX_UPLOAD_MB` (default 5 MB),
blocked type, 5th attachment); for paging: `cursor`. The message says
which case. The 413 cap is the file limit + 64 KiB (5.06 MB default).
A JSON body over 1 MB, or an upload body over 5 MB + 64 KB (the file
plus form overhead), is cut off before parsing with 413. In front of
the API, nginx also refuses any body over 6 MB with the same 413 JSON.

## Objects

**user**: `id`, `username`, `email`, `created_at`
(only in `/auth/*` answers; others never see an email).

**post**:
`id`, `author` (`{"username": "..."}`), `title`, `prompt`, `model`,
`notes` (string or null), `created_at`, `edited_at` (null until
edited), `like_count`, `comment_count`, `liked_by_me`, `attachments`
(list, oldest first).

**attachment**: `id`, `post_id`, `kind` (`image` | `file`),
`content_type`, `original_name`, `size_bytes`, `url`
(`/api/v1/media/{id}`), `created_at`.

**comment**: `id`, `post_id`, `author` (`{"username": "..."}`),
`body`, `created_at`.

**profile**: `username`, `created_at`, `post_count`.

## Auth

| Method + path         | Who    | Body                   | Success         |
|-----------------------|--------|------------------------|-----------------|
| GET `/auth/csrf`      | Anyone | -                      | 200 csrf        |
| POST `/auth/register` | Anyone | username, email, pass. | 201 user + csrf |
| POST `/auth/login`    | Anyone | `login`, `password`    | 200 user + csrf |
| POST `/auth/logout`   | Anyone | -                      | 204             |
| GET `/auth/me`        | Member | -                      | 200 user        |

"csrf" = `{"csrf_token": "..."}`; "user + csrf" =
`{"user": {...}, "csrf_token": "..."}`.

- `register`: username 3-30 of `[a-zA-Z0-9_]`, valid email (max 254,
  stored lowercased), `password` 8-128 chars. Username and email are unique ignoring case;
  the username keeps the case it was typed in. Taken -> 409 `conflict`
  with `field` `username` (checked first) or `email`. Logs the new
  member in.
- `login`: `login` is a username or an email. A value with `@` is
  matched as email, otherwise as username, both ignoring case. Unknown
  user and wrong password both give 401 `invalid_credentials` with the
  same message and similar timing. `login` is 1-254 chars and
  `password` 1-128; outside that -> 422.
- `login` limit: 5 failed logins per client IP per minute. The 6th try
  answers 429 `rate_limited` with `Retry-After`, even with the right
  password; it is checked after CSRF and before the body. Successful
  logins don't count.
- `register` and `login` start a fresh session and return a new
  `csrf_token`; the old token stops working.
- `logout` deletes the session cookie (`Max-Age=0`) and answers 204
  with no body, also without a login. Like every write it still needs
  a valid `X-CSRF-Token`: without a session cookie there is no token,
  so it answers 403 `csrf_failed` (call `GET /auth/csrf` first). The
  client then calls `GET /auth/csrf` again, which starts a fresh
  visitor session.

## Posts

| Method + path        | Who    | Limit  | Success            |
|----------------------|--------|--------|--------------------|
| GET `/posts`         | Member | -      | 200 page of post   |
| POST `/posts`        | Member | 10/min | 201 post           |
| GET `/posts/{id}`    | Member | -      | 200 post           |
| PATCH `/posts/{id}`  | Author | -      | 200 post           |
| DELETE `/posts/{id}` | Author | -      | 204                |

- Body fields: `title` 1-120, `prompt` 1-10000, `model` 1-60 (all
  required on create), `notes` 0-2000 (optional; `""`, blank or null =
  none). Limits count characters of the trimmed value. `title` and
  `model` are stored trimmed; `prompt` and `notes` are stored exactly as
  sent (indentation matters). A NUL character in any field -> 422.
- `GET /posts` is the feed: all members' posts, newest first.
- `PATCH`: any subset of the fields, at least one. `edited_at` is set
  only when a value really changes. Not the author -> 403, even when
  the body is also invalid (owner is checked before body).
- `DELETE` removes the post with its attachments (rows and files),
  likes and comments.

## Attachments and media

| Method + path                  | Who    | Limit  | Success        |
|--------------------------------|--------|--------|----------------|
| POST `/posts/{id}/attachments` | Author | 20/min | 201 attachment |
| DELETE `/attachments/{id}`     | Author | -      | 204            |
| GET `/media/{id}`              | Member | -      | 200 file bytes |

- Upload is `multipart/form-data` with one field `file`, one file per
  request.
- Allowed (from the bytes, not the name): PNG, JPEG, GIF, WebP
  (`kind: image`, shown inline); PDF (`kind: file`); and `.txt`, `.md`,
  `.csv`, `.json` only when the bytes are valid UTF-8 without NUL
  (`kind: file`, served as `text/plain` download). SVG, zip and
  everything else -> 422.
- A 5th file on a post, a file over 5 MB, an empty file, or a name
  that is blank or over 255 chars -> 422 (`field` `file`). Only the
  base name is kept (`../a.png` -> `a.png`).
- `/media/{id}` sends the stored `content_type`,
  `X-Content-Type-Options: nosniff`, `Cache-Control: private`, and
  `Content-Disposition`: `inline` for images, `attachment` for files,
  with the original name. Unknown id, or a file missing on disk ->
  404.

## Likes

| Method + path             | Who    | Success                          |
|---------------------------|--------|----------------------------------|
| PUT `/posts/{id}/like`    | Member | 200 `{liked: true, like_count}`  |
| DELETE `/posts/{id}/like` | Member | 200 `{liked: false, like_count}` |

Both are idempotent: liking twice or unliking twice changes nothing and
answers 200 with the current state. Members may like their own posts.

## Comments

| Method + path               | Who    | Limit  | Success             |
|-----------------------------|--------|--------|---------------------|
| GET `/posts/{id}/comments`  | Member | -      | 200 page of comment |
| POST `/posts/{id}/comments` | Member | 30/min | 201 comment         |
| DELETE `/comments/{id}`     | Author | -      | 204                 |

- `body` 1-1000 chars after trimming, stored trimmed. Listed oldest
  first.
- Comments cannot be edited. Only the comment's author may delete it;
  the post's author cannot delete other members' comments.

## Users

| Method + path                 | Who    | Success          |
|-------------------------------|--------|------------------|
| GET `/users/{username}`       | Member | 200 profile      |
| GET `/users/{username}/posts` | Member | 200 page of post |

Lookup ignores case. Posts are newest first, same shape as the feed.
Unknown username -> 404 on both.

## Health

`GET /api/health` (Anyone) -> 200
`{"status": "ok", "version": "<commit sha>", "db": "ok"}`, or 503
`{"status": "degraded", "version": "<commit sha>", "db": "error"}`
when `SELECT 1` fails (not the error shape). No auth, no CSRF.

## Edge cases

| Case                                 | Answer                         |
|--------------------------------------|--------------------------------|
| Register `Alice` when `alice` exists | 409 `conflict`, `username`     |
| Register an email in other case      | 409 `conflict`, `email`        |
| Login `alice@x.io` or `ALICE`        | Both log in the same member    |
| Edit someone else's post             | 403 `forbidden`                |
| Edit a deleted or unknown post       | 404 `not_found`                |
| Edit without CSRF while logged out   | 403 `csrf_failed` (CSRF first) |
| 5th attachment                       | 422 `validation_error`, `file` |
| `.exe` renamed to `.png`             | 422 `validation_error`, `file` |
| 5.1 MB file                          | 422 `validation_error`, `file` |
| Upload body over 5 MB + 64 KB        | 413 `payload_too_large`        |
| JSON body over 1 MB                  | 413 `payload_too_large`        |
| Cursor of the last page              | 200, `items: []`, cursor null  |
| Cursor of a since-deleted post       | 200, page continues after it   |
| Garbage cursor                       | 422 `validation_error`,`cursor`|
| Unlike a post twice                  | 200 `liked: false` both times  |
| Like a deleted post                  | 404 `not_found`                |
| 11th post in one minute              | 429 `rate_limited`             |
| 6th failed login from one IP in 60 s | 429 `rate_limited`             |
| Session of a deleted user            | 401, cookie cleared            |
