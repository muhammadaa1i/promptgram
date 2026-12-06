# Frontend spec

React + Vite + TypeScript, TanStack Query, React Router. Tests: Vitest +
Testing Library (units, components), Playwright (journeys, see testing.md).
It talks to the API only (`/api/v1`, see api.md). Rules for all code: no
`any`, no `fetch` outside `api/`, one component per file, lines <= 80.

## 1. Screens and routes

| Route | Who | Screen |
|-------|-----|--------|
| `/login`, `/register` | visitors only | LoginPage, RegisterPage |
| `/` | members | FeedPage (newest first) |
| `/posts/new` | members | PostNewPage |
| `/posts/:id` | members | PostPage (post, likes, comments) |
| `/posts/:id/edit` | members, author | PostEditPage |
| `/u/:username` | members | ProfilePage |
| anything else | all | NotFoundPage |

An id or username that cannot exist (bad shape) renders NotFoundPage at once,
without calling the API.

## 2. Folders (`frontend/src/`)

```
pages/       one component per screen (the table above), route elements
components/  shared UI: PostCard, PostForm, LikeButton, CopyButton,
             AttachmentPicker, CommentList, states (Loading, ErrorState...)
api/         client.ts (the one client), types.ts, one file per resource:
             auth.ts posts.ts attachments.ts likes.ts comments.ts users.ts
hooks/       TanStack Query hooks (usePosts, useLike...) and useMe
auth/        RequireMember, VisitorsOnly (guards), session helpers
router.tsx   route table      main.tsx   providers (Query, Router)
```

Pages compose components and hooks; components never call `api/` directly,
hooks do. Types are hand-written in `api/types.ts` (snake_case as the API
sends it) and every answer is parsed with a zod schema at the boundary, so a
wrong answer fails in the client, not deep in a component.

## 3. API client (`api/client.ts`)

- Relative URLs only (`/api/v1/...`); nginx and the Vite proxy make it
  same-origin, so the HttpOnly cookie rides along. No base-URL env var.
- One function `request<T>(method, path, {body, schema})`. JSON in and out;
  uploads send `FormData` (no hand-set content type).
- CSRF: the token comes from `GET /auth/csrf`, is kept in memory, and is
  added as a header on every PUT, POST, PATCH, DELETE. If the API answers
  the CSRF error code, the client fetches a new token and retries once.
- Errors: the client throws `ApiError {status, code, message}` built from the
  `{code, message}` body (network failure: `status 0`). Codes: see api.md.
- A 401 on any call other than login clears the `["me"]` cache and sends the
  visitor to `/login?next=<current path>`.

## 4. Query keys and invalidation

| Key | Data |
|-----|------|
| `["me"]` | the session (`/auth/me`); 401 = visitor, not an error |
| `["feed"]` | infinite list of posts, pages of 20 by cursor |
| `["post", id]` | one post (with like and comment counts, attachments) |
| `["comments", id]` | comments of a post, oldest first, paged by cursor |
| `["user", username]` | profile; `["user", username, "posts"]` its posts |

| Mutation | Effect |
|----------|--------|
| login, register | set `["me"]`, go to `next` or `/` |
| logout | clear the whole cache, go to `/login` |
| create post | set `["post", id]`, invalidate `["feed"]`, author's posts |
| edit post | set `["post", id]`, invalidate `["feed"]`, author's posts |
| delete post | remove `["post", id]`, invalidate feed and posts, go `/` |
| upload or delete attachment | invalidate `["post", id]` |
| like, unlike | optimistic (section 6); no refetch of the feed |
| add or delete comment | invalidate comments, `["post", id]`, `["feed"]` |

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
  and the post in every `["feed"]` page, send. On failure put the old value
  back and show a short error. One request in flight per button.
- **Copy prompt:** in a secure context use `navigator.clipboard.writeText`.
  On plain HTTP (or if it throws): select the text in a hidden textarea
  and call `document.execCommand("copy")`. If that fails too, select the
  prompt on screen and show "Press Ctrl+C". Success shows "Copied" for 2 s.
- **Attachments:** 0-4 files, each at most 5 MB, checked in the browser
  before any upload (count, size, and an empty file). The server checks the
  type by bytes. Create flow: post first, then each file; a failed file
  leaves the post created and opens its edit page with the error per file.
- **Forms:** react-hook-form + zod (ADR 0011). Limits mirror
  requirements.md (the server stays the judge); submit is disabled while
  sending, so a double click makes one request:

  | Field | Rule |
  |-------|------|
  | username (register) | 3-30, letters, digits, `_` |
  | password (register) | at least 8 |
  | login identifier | username or email, not empty |
  | title / prompt / model | 1-120 / 1-10000 / 1-60 |
  | notes | 0-2000 |
  | comment | 1-1000 |

  Server answers: 422 shows under the field it names; 409 (duplicate
  username or email) under that field; 401 (bad login) one message at the
  top, same for a wrong name or password; 403 CSRF is retried once
  (section 3), 403 not owner is the 403 state (section 7).
- **Own posts:** edit and delete show only for the author; delete asks to
  confirm. Comments: delete shows only on your own.
- **Media:** attachments show as `<img src="/api/v1/media/{id}">` (same
  cookie), with width and height set so the page does not jump.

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

## 9. Open points for Backend

- `/u/:username` lists the member's posts (requirements US-06): is it part
  of `/users/{username}` or a separate paged list? Section 4 assumes a list.
- Stable `code` values for: CSRF invalid, 401, 403 not owner, 404, 409, 422
  (with the failing field name), 429. The client switches on `code`.
- Does the post answer carry `liked_by_me`, `like_count`, `comment_count`,
  `author`, `attachments[{id,...}]`? The like and feed screens need all five.
- Comments: paged by cursor too? Page size?
