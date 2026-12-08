# Security

What protects members and their data, and how each rule is tested.

## Passwords

- Stored only as a scrypt hash (`werkzeug` scrypt, random salt).
- Never logged, never returned, never in an error message.
- Login answers 401 `invalid_credentials` with one message for an
  unknown user and a wrong password; an unknown user still runs one
  hash check against a dummy hash, so timing does not tell them apart.
- Register does say "username taken" (409): that is needed for the
  form and accepted by the requirements.

## Session cookie

| Setting      | Value                                            |
|--------------|--------------------------------------------------|
| Name         | `pg_session`                                     |
| Content      | `user_id`, `csrf_token`, `issued_at`             |
| Signed       | Flask session (itsdangerous HMAC with `SECRET_KEY`) |
| `HttpOnly`   | yes: page scripts cannot read it                 |
| `SameSite`   | `Lax`                                            |
| `Secure`     | from `SESSION_COOKIE_SECURE` (plain HTTP today)  |
| Lifetime     | 7 days from login, checked on the server too     |

- `SECRET_KEY` comes from the environment, at least 32 chars; the app
  will not start without it. Changing it logs everyone out.
- The server rejects a session whose `issued_at` is older than 7 days,
  even if the browser kept the cookie.
- Login and register replace the whole session (no fixation); logout
  deletes the cookie.
- A session whose user no longer exists answers 401 and is cleared.
- Known limit: the cookie is stateless, so a stolen copy works until it
  expires; logout clears only this browser. See ADR 0002.

## CSRF

- `GET /api/v1/auth/csrf` returns a random token
  (`secrets.token_urlsafe(32)`) kept in the session.
- Every POST, PUT, PATCH and DELETE must send it in `X-CSRFToken`;
  compared with `hmac.compare_digest`. Missing or wrong -> 403
  `csrf_failed`, checked before anything else (login too).
- GET requests never change data, so they need no token.
- `SameSite=Lax` is a second layer, not the main one.

## Ownership

- Edit or delete of a post, an attachment or a comment: only its
  author, else 403 `forbidden`. The check runs in the feature's
  service (`load_own_post`, `load_own_attachment`, ...), called by the
  route's use case after "found" and before the body is validated.
- Ids come from the URL; the author always comes from the session,
  never from the body.

## Rate limits (per member, per minute)

| Action             | Limit | Counted from                       |
|--------------------|-------|------------------------------------|
| Create post        | 10    | `write_events` (kind post), 60 s   |
| Upload attachment  | 20    | `write_events` (kind upload), 60 s |
| Create comment     | 30    | `write_events` (kind comment), 60 s |

Over the limit -> 429 `rate_limited` with `Retry-After`. Counting rows
in Postgres works across all gunicorn workers and needs no extra
service. Each create writes an event, so deleting the item never
refunds; rejected requests record none (ADR 0040).

Login: 10 failed logins per client IP per minute, counted from
`login_failures`. The 11th try is 429 even with the right password; a
success doesn't count. Register: 5 requests per client IP per minute
(`REGISTER_LIMIT_PER_MINUTE`, raised only for e2e), every attempt
counted (also 409/422) from `register_attempts`, so taken emails
can't be probed fast (ADR 0043). The IP comes from nginx's
`X-Forwarded-For` only when `PROXY_HOPS=1` (ProxyFix), otherwise from
the socket (ADR 0041).

## Uploads

- One file per request, read in chunks; stops at 5 MB + 1 byte -> 422.
  nginx refuses bodies over 6 MB before they reach the api, with the
  same 413 `payload_too_large` JSON the api uses.
- Type from the first bytes, name extension must fit it; never the
  client's `Content-Type`: PNG, JPEG, GIF, WebP, PDF; text only for
  `.txt`, `.md` names whose whole file is valid UTF-8
  with no NUL bytes. SVG (it can carry scripts), zip and all else -> 415.
- Flask's `MAX_CONTENT_LENGTH` (5 MB + 64 KB) and a 1 MB JSON cap
  answer 413 `payload_too_large` before any parsing.
- Stored under a random 32-hex name in `UPLOAD_DIR`, outside nginx's web
  root; the original name is kept only in the database.
- Served only through `GET /api/v1/media/{id}` to logged-in members,
  with `X-Content-Type-Options: nosniff`; files download as
  attachments, only images show inline.
- Max 4 per post, enforced under a row lock (see `data-model.md`).

## HTTP headers

nginx adds these to every answer (page, assets, `/api/`, errors) from
`frontend/security-headers.conf`; `deploy/smoke.sh` checks them on `/`,
an asset, `/api/health` and a 404:

- `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`
- `Referrer-Policy: same-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- `Content-Security-Policy`: `default-src 'self'`, no inline script,
  `object-src 'none'`, `frame-ancestors 'none'`, `form-action 'self'`
- no `Strict-Transport-Security` while the site is plain HTTP; the
  nginx version is hidden (`server_tokens off`).

nginx 1.27 drops server-level `add_header` lines in a location that has
its own, so the file is included again in each such location.

## Database and secrets

- `db` has no published port: only `api` reaches it on the private
  Compose network.
- `api` and `migrate` run as uid 10001 with a read-only root
  filesystem (only `/tmp` and the uploads volume are writable),
  `cap_drop: ALL` and `no-new-privileges`. `web` runs unprivileged
  nginx (uid 101, port 8080 inside the container).
- The app connects with its own role, not the `postgres` superuser.
- The real `.env` exists only on the server; `.env.example` holds names
  and fake values only.
- SQL only through SQLAlchemy with bound parameters, never string
  formatting.

## Errors and logs

- Production runs with `DEBUG` off; a 500 answers
  `{"code": "internal_error", ...}` with no stack trace.
- Logs never contain passwords, cookies, CSRF tokens or file bytes.

## Tests never touch real data

- The test setup refuses to start unless the database name in
  `DATABASE_URL` ends in `_test`; this check runs before the first
  connection.
- Browser tests use a throw-away database that is dropped afterwards.
- Every rule above has an API test: missing CSRF, no login, another
  member's post, 11th post, renamed `.exe`, 5 MB + 1 byte, 5th file.
