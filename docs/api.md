# API

All paths start with `/api/v1`, except `GET /api/health`.
The React app is the only client. Field limits come from
`requirements.md`.

## Rules for every endpoint

- JSON in and out, `snake_case` keys, times in ISO 8601 UTC
  (`2026-12-06T10:00:00Z`), ids are integers.
- Errors always look like
  `{"error": {"code": "...", "message": "...", "fields": {...}}}`.
  `fields` maps the input name to one sentence
  (`{"title": "Must be 1 to 120 characters."}`) and is only present on
  409 and 422, so the form can mark the input. On 422 `message` is
  always `Some fields are not valid.`; on 409 it is the same sentence
  as in `fields` (`Username is already taken.`).
- Field texts: `This field is required.`, `This field is not
  allowed.`, `Must be text.`, `Must be 1 to N characters.`,
  `Must be at least N characters.` (`1 character.` when N is 1),
  `Must be at most N characters.`,
  `Must not contain NUL characters.`, `Must not be empty.`,
  `Must be a valid email address.`,
  `Must be 3 to 30 letters, digits or _.`,
  `Give at least one field.` (`body`), `Must be a JSON object.`
  (`body`), `Not a valid page cursor.` (`cursor`).
- Unknown keys in a body are rejected (422). A body that is not a JSON
  object (bad JSON, an array) -> 422 with `fields.body`. A NUL
  character in any text field -> 422.
- Lists return `{"items": [...], "next_cursor": "..." | null}`,
  20 items per page. Pass `?cursor=<next_cursor>` for the next page.
- Every request that changes data (POST, PUT, PATCH, DELETE) sends the
  header `X-CSRFToken` with the token from `GET /auth/csrf`.
- Checks run in this order: CSRF, login, limit, found, owner, body.
  The first failing check decides the answer.
- Who may call: **Anyone** = no login needed; **Member** = logged in;
  **Author** = the member who created the post or comment.

## Error codes (stable; the client may switch on them)

| Status | `code`                | `fields`| When                         |
|--------|-----------------------|---------|------------------------------|
| 400    | `validation_error`    | -       | Request Flask can't parse    |
| 401    | `unauthorized`        | -       | No valid session             |
| 401    | `invalid_credentials` | -       | Login failed, one message    |
| 403    | `csrf_failed`         | -       | `X-CSRFToken` missing/wrong  |
| 403    | `forbidden`           | -       | Caller is not the author     |
| 404    | `not_found`           | -       | Unknown id, username, route  |
| 405    | `method_not_allowed`  | -       | Route exists, method doesn't |
| 409    | `conflict`            | yes     | Username or email taken      |
| 409    | `attachment_limit`    | -       | Post already has 4 files     |
| 413    | `file_too_large`      | -       | Upload file over 5 MB        |
| 413    | `payload_too_large`   | -       | Body over the cap (below)    |
| 415    | `unsupported_file_type` | -     | Type or extension not allowed|
| 422    | `validation_error`    | yes     | Body, query, file or cursor  |
| 429    | `rate_limited`        | -       | Limit hit; `Retry-After` set |
| 4xx    | `bad_request`         | -       | Any other client error       |
| 500    | `internal_error`      | -       | Bug; details in server log   |

422 `fields` keys for files: `file` (missing, empty, two files, no
name or a name over 255 chars); for paging: `cursor`. The text says
which case. 409/413/415 upload answers have no `fields`, e.g.
`{"error": {"code": "unsupported_file_type", "message": "This file
type is not allowed."}}`. The 413 cap is the file limit + 64 KiB (5.06 MB default).
A JSON body over 1 MB, or an upload body over 5 MB + 64 KB (the file
plus form overhead), is cut off before parsing with 413. In front of
the API, nginx also refuses any body over 6 MB with the same 413 JSON.

## Objects

**user**: `id`, `username`, `email`, `created_at`
(only in `/auth/*` answers; others never see an email).

**post**:
`id`, `author` (`{"id": 1, "username": "..."}`), `title`, `prompt`,
`model` (string or null), `description` (string or null), `edited`
(bool), `created_at`, `updated_at` (= `created_at` until a real
edit), `like_count`, `comment_count`, `liked_by_me`, `bookmarked_by_me`
(only the caller's own bookmark), `attachments` (list, oldest first).


**attachment**: `id`, `post_id`, `kind` (`image` | `file`),
`content_type`, `original_name`, `size_bytes`, `url`
(`/api/v1/media/{id}`), `created_at`.

**comment**: `id`, `post_id`, `author` (`{"id": 1, "username": "..."}`),
`body`, `created_at`, `edited_at` (null until the body really changes).

**profile**: `username`, `created_at`, `post_count`, `follower_count`,
`following_count`, `followed_by_me`. `PUT`/`DELETE /users/{username}/follow`
answer `{following, follower_count}`; following yourself -> 422
`fields.username`. `GET /posts?following=1` is the feed of members I follow
(any other value -> 422 `fields.following`).

## Auth

| Method + path         | Who    | Body                   | Success         |
|-----------------------|--------|------------------------|-----------------|
| GET `/auth/csrf`      | Anyone | -                      | 200 csrf        |
| POST `/auth/register` | Anyone | username, email, pass. | 201 user        |
| POST `/auth/login`    | Anyone | identifier, password   | 200 user        |
| POST `/auth/logout`   | Anyone | -                      | 204             |
| GET `/auth/me`        | Member | -                      | 200 user        |

"csrf" = `{"csrf_token": "..."}`; "user" = the plain user object.

- `register`: username 3-30 of `[a-zA-Z0-9_]`, valid email (max 254,
  stored lowercased), `password` 8-128 chars. Username and email are
  unique ignoring case;
  the username keeps the case it was typed in. Taken -> 409 `conflict`
  with `fields.username` (checked first) or `fields.email`. Logs the new
  member in.
- `login`: `identifier` is a username or an email. A value with `@` is
  matched as email, otherwise as username, both ignoring case. Unknown
  user and wrong password both give 401 `invalid_credentials` with the
  same message and similar timing. `identifier` is 1-254 chars and
  `password` 1-128; outside that -> 422. The old `login` key -> 422
  with `fields.identifier`.
- `login` limit: 10 failed logins per client IP per minute. The 11th
  try answers 429 `rate_limited` with `Retry-After`, even with the
  right password; it is checked after CSRF and before the body.
  Successful logins don't count.
- `register` limit: 5 requests per client IP per minute, every attempt
  counts (also a 409 or 422). The 6th answers 429, checked after CSRF
  and before the body (ADR 0043).
- Every 429 body is `{"error": {"code": "rate_limited", "message":
  "Too many requests"}}` plus a `Retry-After` header in seconds.
- `register` and `login` start a fresh session; the old CSRF token
  stops working. The client calls `GET /auth/csrf` again for the new
  one (same after `logout`).
- `logout` deletes the session cookie (`Max-Age=0`) and answers 204
  with no body, also without a login. Like every write it still needs
  a valid `X-CSRFToken`: without a session cookie there is no token,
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

- Body fields: `title` 1-120, `prompt` 1-10000 (both required on
  create), `model` 0-60 and `description` 0-2000 (optional; left out,
  `""`, blank or null = null). Limits count characters of the trimmed
  value. `title` and `model` are stored trimmed; `prompt` and
  `description` are stored exactly as
  sent (indentation matters). A NUL character in any field -> 422.
- `GET /posts` is the feed: all members' posts, newest first.
  `?following=1` keeps only posts by members the caller follows
  (following nobody -> 200 empty page); `0` or empty = all; any other
  value -> 422 (`fields.following`). The cursor keeps working with it.
- `PATCH`: any subset of the fields, at least one. `title`/`prompt`
  can't be null; `model`/`description` null or `""` clears them, left
  out keeps them. `edited` turns true and `updated_at` moves only when
  a value really changes. Not the author -> 403, even when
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
- Allowed (type from the bytes): PNG `.png`, JPEG `.jpg`/`.jpeg`,
  GIF `.gif`, WebP `.webp` (`kind: image`, shown inline); PDF `.pdf`
  (`kind: file`); `.txt` (`text/plain; charset=utf-8`) and `.md`
  (`text/markdown; charset=utf-8`) only when the bytes are valid
  UTF-8 without NUL (`kind: file`, download). SVG, zip, csv, json and
  everything else -> 415 `unsupported_file_type`.
- The name's last extension must fit that type (any case). A PNG
  named `x.exe`, `a.jpg`, `a.png.exe` or with no extension -> 415;
  `a.exe.png` and `A.PNG` are fine.
- A 5th file on a post -> 409 `attachment_limit`; a file over 5 MB
  -> 413 `file_too_large`. An empty file, or a name that is blank or
  over 255 chars -> 422 (`fields.file`). Only the base name is kept
  (`../a.png` -> `a.png`).
- `/media/{id}` sends the stored `content_type`,
  `X-Content-Type-Options: nosniff`,
  `Cache-Control: private, max-age=86400`, and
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

## Bookmarks

| Method + path                 | Who    | Success                     |
|-------------------------------|--------|-----------------------------|
| PUT `/posts/{id}/bookmark`    | Member | 200 `{bookmarked: true}`    |
| DELETE `/posts/{id}/bookmark` | Member | 200 `{bookmarked: false}`   |
| GET `/me/bookmarks`           | Member | 200 page of post            |

- Both writes are idempotent and answer 200 with the new state. A
  missing post -> 404. Bookmarking your own post -> 422
  `validation_error` (`fields.post_id`); removing a bookmark from it
  answers 200 (nothing to remove).
- Bookmarks are private: no count, and `/me/bookmarks` lists only the
  caller's own, newest saved first, keyset pages of 20 (the cursor
  holds the time saved).
| Method + path                | Who    | Success                  |
|------------------------------|--------|--------------------------|
| PUT `/posts/{id}/bookmark`    | Member | 200 `{bookmarked: true}`  |
| DELETE `/posts/{id}/bookmark` | Member | 200 `{bookmarked: false}` |
| GET `/me/bookmarks`          | Member | 200 page of post         |

Frontend contract (assumed until the backend documents it): both writes are
idempotent and answer 200 with the current state. The list is the caller's
own saved posts, newest saved first, same page shape as the feed
(`items`, `next_cursor`). Unknown post -> 404.

## Comments

| Method + path               | Who    | Limit  | Success             |
|-----------------------------|--------|--------|---------------------|
| GET `/posts/{id}/comments`  | Member | -      | 200 page of comment |
| POST `/posts/{id}/comments` | Member | 30/min | 201 comment         |
| PATCH `/comments/{id}`      | Author | 30/min | 200 comment         |
| DELETE `/comments/{id}`     | Author | -      | 204                 |

- `body` 1-1000 chars after trimming, stored trimmed. Listed oldest
  first.
- Only the comment's author may edit or delete it; the post's author
  cannot change other members' comments.
- PATCH takes `{"body": "..."}` with the same rules as POST. It shares
  the 30/min comment limit, and only a real change counts toward it.
  `edited_at` moves only when the trimmed body differs; sending the
  same text answers 200 with `edited_at` unchanged.

## Users

| Method + path                     | Who    | Success          |
|-----------------------------------|--------|------------------|
| GET `/users/{username}`           | Member | 200 profile      |
| GET `/users/{username}/posts`     | Member | 200 page of post |
| PUT `/users/{username}/follow`    | Member | 200 follow state |
| DELETE `/users/{username}/follow` | Member | 200 follow state |

Lookup ignores case. Posts are newest first, same shape as the feed.
Unknown username -> 404 on all of them.

- Follow state: `{"following": true, "follower_count": 3}` (the
  followed member's count). Follow and unfollow are idempotent:
  following twice or unfollowing someone you don't follow is a 200.
- Order: CSRF 403, login 401, found 404, then your own name -> 422
  (`fields.username`).
- Profile counts come from the real follow rows; `followed_by_me` is
  false on your own profile.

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
| 5th attachment                       | 409 `attachment_limit`         |
| `.exe` renamed to `.png`             | 415 `unsupported_file_type`    |
| PNG renamed to `.exe` or `.jpg`      | 415 `unsupported_file_type`    |
| 5.1 MB file                          | 413 `file_too_large`           |
| Upload body over 5 MB + 64 KB        | 413 `payload_too_large`        |
| JSON body over 1 MB                  | 413 `payload_too_large`        |
| Cursor of the last page              | 200, `items: []`, cursor null  |
| Cursor of a since-deleted post       | 200, page continues after it   |
| Garbage cursor                       | 422 `validation_error`,`cursor`|
| Unlike a post twice                  | 200 `liked: false` both times  |
| Like a deleted post                  | 404 `not_found`                |
| 11th post in one minute              | 429 `rate_limited`             |
| 11th failed login from one IP in 60 s| 429 `rate_limited`             |
| 6th register from one IP in 60 s     | 429 `rate_limited`             |
| Session of a deleted user            | 401, cookie cleared            |
