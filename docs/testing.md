# Testing

How PromptGram is tested. Scope, limits and status codes come from
`requirements.md` and `api.md`; this file only says what must be proven.

## 1. Rules

- **Tests first.** Every user story gets its failing test (red) before any
  code (green). The PR shows the test commit before the code commit.
- **No story is done** until its e2e journey (section 4) passes in CI.
- A bug fix starts with a test that reproduces it.
- Tests never depend on each other or on run order. Each test creates its
  own users and posts, with unique names.
- No sleeps. Wait for a condition (Playwright auto-wait, `waitFor`).

## 2. Levels

| Level | Tool | Runs against |
|-------|------|--------------|
| API unit + integration | pytest | real Postgres, `*_test` db |
| UI | Vitest + Testing Library | jsdom, API mocked at fetch |
| e2e | Playwright | prod images, throw-away db |

### API (pytest)

- Unit: pure logic (validators, cursor encode/decode, byte-sniffing of file
  types, password hashing, rate-limit window). No database.
- Integration: Flask test client against real Postgres. Mocking the database
  is not allowed: constraints, cascades and cursor queries must be real.
- **DB guard.** The test config reads `TEST_DATABASE_URL`. If the database
  name does not end in `_test`, the suite aborts before any query, and a
  pytest test proves the guard refuses `promptgram`, `postgres`, `x_test2`.
  Tests never fall back to `DATABASE_URL`.
- Schema comes from the real migrations, run once per session. Each test is
  isolated by a transaction rollback or table truncate, never by hand-made
  cleanup.
- Uploads go to a temp dir per session, deleted at the end.
- Time-dependent code (7-day cookie, rate-limit minute) takes an injected
  clock; tests do not wait for real time.

### UI (Vitest + Testing Library)

- Test behaviour a user sees: roles, labels, text. No snapshots of markup.
- One spec per component or hook, next to its file.
- Cover each form: required, max length, server 422 shown on the field,
  submit disabled while pending, network error message.
- Cover guards: logged out redirects to `/login` with the return path; after
  login the user lands on the saved path.
- Cover copy-prompt with `navigator.clipboard` missing (HTTP) and present.
- Cover optimistic like: rolled back when the server answers an error.

### e2e (Playwright)

- Runs against the production images from `docker-compose` e2e stack
  (web, api, db), never against dev servers.
- A throw-away database per run, created at start and dropped at end
  (`make e2e` does both, also on failure).
- Real browser, real cookies, real CSRF. No mocked routes in e2e.
- One spec file per journey (section 4). Chromium in CI; traces and
  screenshots kept as artifacts on failure.
- Retries off. A flaky test is fixed or deleted, not retried.

## 3. Coverage gates

- API line coverage **>= 80%** (`pytest --cov --cov-fail-under=80`).
- UI line coverage **>= 70%** (Vitest `thresholds.lines: 70`).
- CI fails below either number. The gate is never lowered to pass a PR.
- e2e has no percentage; its gate is "all journeys green".
- Excluded from coverage: migrations, config, `main` entrypoints. The list
  lives in the coverage config, not in the PR.

## 4. e2e journeys (one per story)

Each journey is one spec and must pass from a clean database.

1. **Register**: fill the form, land logged in; header shows username.
2. **Login by username**: log out, log in with username and password.
3. **Login by email**: same user, log in with email.
4. **Stay logged in**: reload and reopen the browser context; still logged
   in (cookie is HttpOnly, not readable from page JS).
5. **Logout**: header returns to guest; `/posts/new` redirects to `/login`;
   old cookie is rejected by the API.
6. **Create post**: title, prompt, model, description; post page shows all four.
7. **Edit post**: change fields; feed and page show the new values.
8. **Delete post**: confirm; post gone from feed, profile and by URL (404).
9. **Attachments**: attach 1 to 4 files; they show on the post; open one
   via `/media/{id}`; remove one while editing.
10. **Feed load more**: seed 25 posts; first page has 20, "load more" adds 5
    and then disappears. Newest first, no duplicates.
11. **Profile**: `/u/:username` lists only that user's posts; unknown
    username shows the 404 screen.
12. **Like / unlike**: count and state change at once and survive a reload.
13. **Comment / delete comment**: comments oldest first; the author deletes
    their own; others see no delete button.
14. **Copy prompt**: button copies the exact prompt text on plain HTTP.
15. **Guard redirect back**: logged out, open `/posts/new`; log in; land on
    `/posts/new`. Same for `/posts/:id/edit`.

## 5. Must-test edge cases

Every endpoint group (auth, posts, attachments, likes, comments) has a test
for each status that group can return, with the `{code, message}` body:

- **401** no or expired session cookie, tampered cookie.
- **403** missing or wrong CSRF token on a write; acting on another user's
  post or comment.
- **404** unknown id, deleted post, unknown username.
- **422** missing, empty, too long or wrong-type fields. Test each limit
  at the edge and one past it: title 120/121, prompt 10000/10001, model
  60/61, description 2000/2001, comment 1000/1001 and empty.
- **429** over the per-minute limit: 10 posts, 20 uploads, 30 comments;
  the next minute works again; limits are per user.

Check order is fixed: CSRF, login, rate limit, found, owner, body. One test
per adjacent pair proves the order, e.g. logged-out + bad body gives 401,
not 422; other user's post + bad body gives 403, not 422.

Named cases that must exist:

- Register with a **duplicate username**, and with a duplicate **email**
  (case-insensitive, `Ann` vs `ann`): both 409 with a clear message, and
  the first account is untouched. Username 3-30 chars of letters, digits
  and `_`: test 2, 3, 30 and 31 chars and a space; password 7 and 8 chars.
- Login by username and by email; wrong password and unknown user:
  401, same message.
- **5th attachment** on a post that already has 4: 422, 4 stay.
- Attachment over 5 MB: 422; exactly 5 MB passes.
- **Renamed wrong file type**: an `.exe` or text file named `a.png`
  gets 422, because type is read from the bytes, not the name or header.
  A real PNG named `a.txt` is accepted as PNG.
- **Edit or delete another user's post**: 403 and the post is unchanged.
- **Cursor end**: last page returns no cursor; a cursor past the end returns
  an empty list; a garbage cursor gives 422 `validation_error` on field
  `cursor`; a post created between two page loads causes no duplicate
  and no gap.
- **Like twice**: second PUT is a no-op (count stays 1); DELETE twice is
  safe; like count never goes negative.
- Delete a post: its attachments, likes and comments are gone from the
  database and the files are gone from disk (`/media/{id}` gives 404).
- Counts (likes, comments) are right on every read path: feed, post, profile.
- Password is stored hashed (never in a response or a log line).
- Session cookie is HttpOnly, SameSite set, expires in 7 days.

## 6. Running

- `make check`: lint, API tests with coverage, UI tests with coverage.
- `make e2e`: build prod images, start the e2e stack, smoke test it, drop
  the throw-away database.

What CI runs (`.github/workflows/`), on every PR and push to main:

- **backend**: `ruff check`, `ruff format --check`, `pytest` (coverage gate
  80% is in `pyproject.toml`).
- **frontend**: `npm run check` (lint, typecheck, Vitest, coverage gate 70%).
- **image**: builds both prod images, starts the e2e stack, then
  1. prints the image sizes and fails if api > 250 MB or web > 80 MB (decimal);
  2. runs `deploy/smoke.sh` (health shows the commit, SPA routes serve the app, oversize upload gives 413 JSON);
  3. runs the Playwright journeys (`npm run test:e2e` in `frontend/`,
     Chromium, against the stack's web URL via `E2E_BASE_URL`); the
     Playwright report is uploaded as an artifact only when they fail.
