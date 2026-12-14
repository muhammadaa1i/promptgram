# Frontend spec

React + Vite + TypeScript, TanStack Query, React Router. Tests: Vitest +
Testing Library (units, components), Playwright (journeys, see testing.md).
It talks to the API only (`/api/v1`, see api.md). Rules for all code: no
`any`, no `fetch` outside `api/`, one component per file, lines <= 80.

## 1. Screens and routes

| Route | Who | Screen |
|-------|-----|--------|
| `/login`, `/register` | visitors only | LoginPage, RegisterPage |
| `/` | members | FeedPage (newest first; `?feed=following` = members I follow) |
| `/posts/new` | members | PostNewPage |
| `/posts/:id` | members | PostPage (post, likes, save, comments) |
| `/posts/:id/edit` | members, author | PostEditPage |
| `/u/:username` | members | ProfilePage (own profile: Posts and Saved tabs) |
| anything else | all | NotFoundPage |

An id or username that cannot exist (bad shape) renders NotFoundPage at once,
without calling the API.

## 2. Folders (`frontend/src/`)

One folder per feature, a shared folder under them, the app shell on top.

```
app/        App shell: query-client.ts, routes/ (route table), components/
            (AppLayout), styles/. The only place that knows every feature.
shared/     api/ (client.ts, csrf.ts, errors.ts), components/ (ConfirmDialog,
            ErrorState, MorePages, form fields ...), hooks/ (query-keys,
            use-cooldown, use-rate-limit-wait, use-form-failure,
            use-send-guard, use-confirm-flow, use-modal-dialog), lib/ (route
            params, error texts, rate-limit, delete-message, is-one-of,
            cursor-pages, page-items, load-more state, post-cache)
features/   auth/ attachments/ bookmarks/ comments/ follows/ likes/ posts/ profile/
test/       MSW server, handlers, render helpers (tests only)
main.tsx    providers (Query, Router)
```

Each feature has the same layers, only the ones it needs:

```
features/<name>/
  api/         zod schemas and the calls to the client (one file per resource)
  components/  one component per file, with its css module and test
  hooks/       TanStack Query hooks and form hooks
  lib/         pure helpers (rules, message texts, reducers)
  pages/       route elements
  index.ts     the public face: what other features and app/ may import
```

Allowed edges (checked by `eslint.boundaries.js`, no cycles):

| Folder      | May import                        |
| ----------- | --------------------------------- |
| shared      | nothing from features or app      |
| auth        | shared                            |
| attachments | shared                            |
| likes       | shared                            |
| follows     | shared, auth                      |
| bookmarks   | shared, auth                      |
| comments    | shared, auth                      |
| posts       | shared, auth, attachments, likes, bookmarks, comments |
| profile     | shared, auth, posts, follows      |
| app         | shared and every feature          |

Inside a feature imports are relative. Across features they go through the
index (`@/features/posts`), never a deep path; shared code is
`@/shared/...`. Tests may import deeper files. A new feature adds its row
to this table and to `eslint.boundaries.js`.

Pages compose components and hooks; components never call `api/` directly,
hooks do. Every answer is parsed with a zod schema from the feature's `api/`
(snake_case as the API sends it) and the types come from `z.infer`, so a
wrong answer fails in the client, not deep in a component.

## 3. API client (`shared/api/client.ts`)

The client is split by job, one small file each in `shared/api/`:
`client.ts` (what the app imports), `create-client.ts` (request,
requestVoid), `execute.ts` (token, retry, lost session), `retry-rules.ts`
(a list; a new retry is a new rule), `csrf-token.ts` (one shared fetch),
`send.ts`, `build-url.ts`, `encode-body.ts`, `parse-body.ts`,
`unauthorized.ts`, `method.ts`, `types.ts`, `transport.ts` (the one
`fetch`). Logic takes a `Transport` shaped like fetch, so tests can hand in
a fake instead of a network.

- Relative URLs only (`/api/v1/...`); nginx and the Vite proxy make it
  same-origin, so the HttpOnly cookie rides along. No base-URL env var.
- `request(method, path, schema, {body, query, signal})`; `requestVoid`
  for 204. JSON in and out; uploads send `FormData` (one field `file`, no
  hand-set content type).
- CSRF: the token comes from `GET /auth/csrf` on the first write and is kept
  in memory. Login, register and logout end the old session, so the old
  token is dead: each drops it and fetches a new one at once (a failed
  fetch is not a failed login; the next write fetches it). The token goes
  in `X-CSRFToken` on every POST, PUT, PATCH, DELETE. On 403 `csrf_failed`
  the client gets a new token and retries once.
- Errors: the client throws `ApiError {status, code, message, fields, field,
  retryAfter}` built from the `{"error": {code, message, fields?}}` body
  (`fields`: field -> reason on a 409 or 422, `field` = the first one;
  network failure: `status 0`, `network_error`). Codes: the table in
  api.md.
- A 401 `unauthorized` on any call other than `/auth/me` (401 there means
  "visitor") clears the `["me"]` cache and sends the visitor to
  `/login?next=<current path>`. `invalid_credentials` is a login error.

## 4. Query keys and invalidation

| Key | Data |
|-----|------|
| `["me"]` | the session (`/auth/me`); 401 = visitor, not an error |
| `["feed"]` | infinite list of posts, pages of 20 by cursor |
| `["feed", "following"]` | the same for `GET /posts?following=1` (posts of members I follow); under `["feed"]` so likes and post changes reach it too |
| `["post", id]` | one post (with like and comment counts, attachments) |
| `["comments", id]` | comments of a post, oldest first, paged by cursor |
| `["user", username]` | profile (`/users/{username}`) |
| `["user", username, "posts"]` | its posts (`/users/{username}/posts`) |
| `["bookmarks"]` | my saved posts (`/me/bookmarks`), infinite list by cursor; read only when the Saved tab opens |

| Mutation | Effect |
|----------|--------|
| login, register | set `["me"]`, go to `next` or `/` |
| logout | clear the whole cache, go to `/login` |
| create post | set `["post", id]`, invalidate `["feed"]`, author's posts |
| edit post | set `["post", id]`, invalidate `["feed"]`, author's posts |
| delete post | remove `["post", id]`, invalidate feed and posts, go `/` |
| upload or delete attachment | invalidate `["post", id]` |
| follow, unfollow | optimistic: set `followed_by_me` and `follower_count` (+1, -1, never below 0) in `["user", name]`, then the answer `{following, follower_count}` replaces the guess; mark `["feed", "following"]` stale (no refetch now); rollback on error, 404 refetches the profile |
| like, unlike | optimistic (section 6): patch the counts in the post page, feed and profile lists (`shared/lib/post-cache.ts`); no refetch |
| save, unsave | optimistic like a like: patch `bookmarked_by_me` in the post page, feed, profile and saved lists; mark `["bookmarks"]` stale (no refetch now) |
| add or delete comment | patch `comment_count` (+1, -1, never below 0) in the post page, feed and profile lists, mark those lists stale (no refetch now), invalidate `["post", id]`; the comment itself is added to or removed from the cached `["comments", id]` pages |

## 5. Guards

- While `["me"]` is loading, show a full-page spinner: no redirect yet.
- `RequireMember`: visitor -> `/login?next=<path+query>`. After a successful
  login the app goes to `next`. `next` must start with one `/` (not `//`,
  no scheme), else it is ignored and the feed opens: no open redirect.
- `VisitorsOnly`: a member who opens `/login` or `/register` goes to `/`.
- Guards only decide what to show; the API still checks everything.

## 6. Behaviour

- **Feed:** newest first; `useInfiniteQuery`; first page 20 posts; a "Load
  more" button asks for the next cursor and hides when there is none. If
  the next page fails, the loaded posts stay and the button turns into
  "Try again". The button is disabled while a page loads (no double click).
- **Like:** the button flips and the count changes at once (PUT or DELETE).
  Steps: cancel in-flight reads, save the old value, patch `["post", id]`
  and the post in every `["feed"]` and `["user", name, "posts"]` page,
  send. The answer `{liked, like_count}` then replaces the guess. On
  failure put the two old values back (only those, so a newer comment
  count stays) and show a short text under the button; it clears on the
  next click. A 404 says "This post no longer exists" and marks the post
  stale. One request in flight per button (a second click is ignored).
  The button is on the post page only; cards show the count.
- **Save:** a "Save" / "Saved" toggle on the post page, next to Like,
  shown to a member on another member's post only (not on my own post,
  not to a visitor). Same steps as Like (PUT saves, DELETE unsaves,
  optimistic, one request in flight); on failure `bookmarked_by_me` goes
  back and a short text shows under the button: 401 "Log in to save
  posts", 403 "You cannot save this post", 404 "This post no longer
  exists" (post marked stale), 429 "Too many saves. Try again in N s.",
  network or 5xx "Could not save the post", 422 the generic text.
- **Saved tab:** on my own profile (`/u/<me>`) a Posts / Saved tab pair.
  Saved lists `GET /me/bookmarks` like the feed (post cards, Load more,
  skeleton, "Try again" on error, "Nothing saved yet" when empty). It is
  read only when opened. Other members' profiles show posts only.
- **Comments:** 20 per page, oldest first, "Load more" like the feed.
  Add: text trimmed, 1-1000 characters, nothing is sent when it is blank,
  too long or has a NUL; one request at a time. On 201 the box empties and
  the count goes up. If the last page is loaded the comment is appended
  to it; if more pages exist it is not inserted (it belongs at the end)
  and a line says "Comment added. Load more to see it." On failure the
  typed text stays: 422 shows under the box, 429 turns the button into
  "Wait N s", network or server errors show above the form, 404 says
  "This post no longer exists". Delete (own comments, with a confirm
  dialog): the comment leaves the list and the count goes down; a 404
  means it is already gone and counts as done; 403 or another failure
  shows the text in the dialog and the list stays as it was. Edit (own
  comments): the text opens in a box in place with Save and Cancel. Save
  is off while the text is blank or the same as before (spaces around it
  do not count); one request at a time. On 200 the stored comment replaces
  the cached one (no count change) and the line shows "edited <date>"
  from `edited_at`. 422 shows under the box, 429 turns Save into "Wait N
  s", network or server errors show above the box; the typed text stays.
  A 403 or 404 closes the box, shows "You can only edit your own
  comments." / "This comment no longer exists." over the list and reads the
  list again.
- **Copy prompt:** in a secure context use `navigator.clipboard.writeText`.
  On plain HTTP (or if it throws): select the text in a hidden textarea
  and call `document.execCommand("copy")`. If that fails too, select the
  prompt on screen and show "Press Ctrl+C". Success shows "Copied" for 2 s.
- **Attachments:** 0-4 files, each at most 5 MB, checked in the browser
  before any upload (count, size, and an empty file). The server checks the
  type by bytes. Files go one request at a time, each with its own row
  (waiting, progress bar, Cancel; on failure the message, Retry, Remove; a
  429 holds Retry for the Retry-After wait). Edit page: a file is sent as
  soon as it is picked. Create flow: files picked before Publish wait in the
  list; Publish makes the post first, then sends them in order. If all
  succeed the post opens. If one fails, the screen stays on a "Post
  created" step (the picked files cannot survive a page change) with that
  row's Retry and links to the post and its edit page; no second post is
  made. A 403 or 404 on a file shows the matching view.
- **Forms:** react-hook-form + zod (ADR 0011). Limits mirror
  requirements.md (the server stays the judge); submit is disabled while
  sending, so a double click makes one request:

  | Field | Rule |
  |-------|------|
  | username (register) | 3-30, letters, digits, `_` |
  | email (register) | a valid email |
  | password (register) | 8-128 |
  | login | username or email (sent as `identifier`), not empty |
  | title / prompt | 1-120 / 1-10000 |
  | model (optional) | 0-60 |
  | description (optional) | 0-2000 |
  | comment | 1-1000 |

  Text is trimmed before the length check, as the API does. Edit sends only
  the changed fields (`PATCH`), and nothing when none changed. Server
  answers: 422 and 409 show under the input named by `field`; 401 (bad
  login) one message at the top, same for a wrong name or password; 403
  `csrf_failed` is retried once (section 3), 403 `forbidden` is the 403
  state (section 7).
- **Own posts:** edit and delete show only for the author; delete asks to
  confirm. Comments: edit and delete show only on your own.
- **Media:** an image attachment shows as `<img src="/api/v1/media/{id}">`
  (same cookie; built from the id, not the `url` field), `alt` = the file
  name, lazy loaded. The API sends no width or height, so the image sits in
  a fixed 4:3 box (`object-fit: contain`) and the page does not jump. Any
  other file is a download link with its name and size. Only the author
  sees "Delete" (with a confirm); a 404 on delete means it is already gone.

## 7. States per screen

| Screen | Loading | Empty | Error |
|--------|---------|-------|-------|
| Feed | skeleton cards | "No posts yet" + New post link | message + Try again |
| Post | skeleton | - | see below |
| Comments | skeleton lines | "No comments yet" | message + Try again |
| Profile | skeleton | "No posts yet" | message + Try again |
| Forms | button busy | - | message at the top |

- **Post not found (404):** page text "This post does not exist or was
  removed" with a link to the feed; the URL stays.
- **Edit of someone else's post (403):** no form; "You can only edit your own
  posts" with a link to the post. Checked on the loaded post (no flash of
  the form) and again if the save answers 403.
- **Unknown user (404):** same style as a missing post.
- **429:** "Too many requests, wait a minute", the button comes back after
  the wait. **Offline / 5xx:** the error state of the screen, never blank.
- Mutations never leave the screen blank on failure: the form keeps what the
  user typed.

## 8. Not in this file

Backend, API paths and error codes (api.md), test levels (testing.md),
build, nginx and CI (ci-deploy.md). Decisions: `docs/decisions/0010-0019`.
