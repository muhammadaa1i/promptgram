# Data model

Nine tables in PostgreSQL 18. Logins need no table (signed cookie,
see `security.md`). Like, comment and follow counts are never stored: the feed
query computes them from the real rows.

```
users 1--n posts 1--n attachments (0-4)
users 1--n likes n--1 posts        (one per member and post)
users 1--n comments n--1 posts
users 1--n follows n--1 users       (follower -> followee)
users 1--n bookmarks n--1 posts    (one per member and post, private)
users 1--n write_events               (rate limits, ADR 0040)
login_failures (no FK, keyed by IP)   (login throttle, ADR 0041)
register_attempts (no FK, keyed by IP) (register throttle, ADR 0043)
```

All ids are `bigint generated always as identity`. All times are
`timestamptz`, default `now()`, stored in UTC. Every foreign key is
`ON DELETE CASCADE`, so deleting a post removes its attachments, likes
comments and bookmarks in the same transaction.

## users

| Column          | Type          | Rules                               |
|-----------------|---------------|-------------------------------------|
| `id`            | bigint        | PK                                  |
| `username`      | varchar(30)   | `^[a-zA-Z0-9_]{3,30}$`, case kept   |
| `email`         | varchar(254)  | stored lower-cased                  |
| `password_hash` | text          | scrypt hash, never the password     |
| `created_at`    | timestamptz   |                                     |

- Unique index on `lower(username)` and on `email`: `Alice` and `alice`
  cannot both exist. The unique index is the real guard; the service
  maps its violation to 409 `conflict` (two racing registers still get
  one 201 and one 409).
- Hash: `werkzeug.security.generate_password_hash(method="scrypt")`
  (N=2^15, r=8, p=1, random salt), checked with `check_password_hash`.

## posts

| Column       | Type           | Rules                               |
|--------------|----------------|-------------------------------------|
| `id`         | bigint         | PK                                  |
| `author_id`  | bigint         | FK `users`                          |
| `title`      | varchar(120)   | 1-120 chars                         |
| `prompt`     | text           | 1-10000 chars trimmed, kept as sent |
| `model`      | varchar(60)    | 0-60 chars trimmed; null = none     |
| `description`| text           | 0-2000 trimmed, kept; null = none   |
| `created_at` | timestamptz    |                                     |
| `edited_at`  | timestamptz    | null until the first real change;   |
|              |                | API: `edited`, `updated_at`         |

- Index `(created_at, id)` for the feed and
  `(author_id, created_at, id)` for profiles
  (Postgres reads them backwards for the newest-first order).
- `prompt` and `description` are `text`: the limits apply to the trimmed
  value in the API, and the stored value keeps its whitespace.

## attachments

| Column          | Type         | Rules                               |
|-----------------|--------------|-------------------------------------|
| `id`            | bigint       | PK                                  |
| `post_id`       | bigint       | FK `posts`                          |
| `kind`          | varchar(5)   | check in (`image`, `file`)          |
| `content_type`  | varchar(100) | from the bytes, never the client    |
| `original_name` | varchar(255) | shown and used for download only    |
| `stored_name`   | varchar(32)  | unique random hex; the file on disk |
| `size_bytes`    | integer      | check 1 .. 5 242 880 (5 MB)         |
| `created_at`    | timestamptz  |                                     |

- Index `(post_id, id)`.
- At most 4 per post: the service locks the post row
  (`SELECT ... FOR UPDATE`), counts, then inserts, so two parallel
  uploads cannot make a 5th.
- The file lives at `$UPLOAD_DIR/<stored_name>`, no extension, so a
  client-chosen name never reaches the file system.

## likes

| Column       | Type        | Rules                                 |
|--------------|-------------|---------------------------------------|
| `post_id`    | bigint      | FK `posts`                            |
| `user_id`    | bigint      | FK `users`                            |
| `created_at` | timestamptz |                                       |

- Primary key `(post_id, user_id)`: no double likes.
- Like = `INSERT ... ON CONFLICT DO NOTHING`; unlike = `DELETE` (zero
  rows is fine). Both stay idempotent under races.

## follows

| Column        | Type        | Rules                                |
|---------------|-------------|--------------------------------------|
| `follower_id` | bigint      | FK `users`                           |
| `followee_id` | bigint      | FK `users`                           |
| `created_at`  | timestamptz |                                      |

- Primary key `(follower_id, followee_id)`: no double follows; it also
  serves "who do I follow" and the `following_count`.
- CHECK `follower_id <> followee_id` (`ck_follows_not_self`).
- Index `ix_follows_followee_id` for the `follower_count`.
- Follow = `INSERT ... ON CONFLICT DO NOTHING`; unfollow = `DELETE`.
  Deleting either user removes the row (cascade).
- `?following=1` on the feed adds `author_id IN (SELECT followee_id
  FROM follows WHERE follower_id = :me)`.

## bookmarks

| Column       | Type        | Rules                                 |
|--------------|-------------|---------------------------------------|
| `user_id`    | bigint      | FK `users`                            |
| `post_id`    | bigint      | FK `posts`; never the member's own    |
| `created_at` | timestamptz | when it was saved                     |

- Primary key `(user_id, post_id)`: no double bookmarks.
- Index `(user_id, created_at, post_id)` for the saved list.
- Same idempotent insert/delete as likes. The own-post rule lives in
  the use case (a CHECK can't see `posts.author_id`).

## comments

| Column       | Type          | Rules                                |
|--------------|---------------|--------------------------------------|
| `id`         | bigint        | PK                                   |
| `post_id`    | bigint        | FK `posts`                           |
| `author_id`  | bigint        | FK `users`                           |
| `body`       | varchar(1000) | 1-1000 chars                         |
| `created_at` | timestamptz   |                                      |
| `edited_at`  | timestamptz   | null until the body really changes   |

- Index `(post_id, created_at, id)` for the list.

## write_events

| Column       | Type        | Rules                                 |
|--------------|-------------|---------------------------------------|
| `id`         | bigint      | PK                                    |
| `user_id`    | bigint      | FK `users`                            |
| `kind`       | varchar(20) | `comment`, `post` or `upload`         |
| `created_at` | timestamptz |                                       |

- One row per created item, written in the item's transaction; rate
  limits count these, so deleting the item never refunds (ADR 0040).
- Index `(user_id, kind, created_at)` for the count and for pruning
  this member's rows older than a minute on each insert.

## login_failures

| Column       | Type        | Rules                                 |
|--------------|-------------|---------------------------------------|
| `id`         | bigint      | PK                                    |
| `ip`         | inet        | client IP of the failed login         |
| `created_at` | timestamptz |                                       |

- One row per 401 from `POST /auth/login`; 10 in a minute block that
  IP with 429 (ADR 0041, 0043). No user FK: most failures have no user.
- Index `(ip, created_at)` for the count and for pruning this IP's
  rows older than a minute on each insert.

## register_attempts

| Column       | Type        | Rules                                 |
|--------------|-------------|---------------------------------------|
| `id`         | bigint      | PK                                    |
| `ip`         | inet        | client IP of the register request     |
| `created_at` | timestamptz |                                       |

- One row per `POST /auth/register` that passed the limit, whatever
  its answer; 5 in a minute block that IP with 429 (ADR 0043).
- Index `(ip, created_at)`, same use as in `login_failures`.

## Feed query (counts computed)

```sql
SELECT p.*, u.username,
  (SELECT count(*) FROM likes l WHERE l.post_id = p.id)    AS like_count,
  (SELECT count(*) FROM comments c WHERE c.post_id = p.id) AS comment_count,
  EXISTS (SELECT 1 FROM likes l
          WHERE l.post_id = p.id AND l.user_id = :me)      AS liked_by_me,
  EXISTS (SELECT 1 FROM bookmarks b
          WHERE b.post_id = p.id AND b.user_id = :me) AS bookmarked_by_me
FROM posts p JOIN users u ON u.id = p.author_id
WHERE (p.created_at, p.id) < (:cursor_time, :cursor_id)    -- if cursor
ORDER BY p.created_at DESC, p.id DESC
LIMIT 21;
```

Attachments for the 20 posts come in one second query
(`WHERE post_id = ANY(:ids)`), never one query per post.

## Cursors

- A cursor is base64url JSON `{"t": "<created_at>", "id": <id>}` of the
  last item on the page. It holds values, not a row reference, so a
  deleted post does not break paging.
- The query asks for 21 rows: if the 21st exists, `next_cursor` is
  built from the 20th; otherwise it is null.
- Comments use the same idea in ascending order with `>`.
- A cursor that does not decode, or has wrong types -> 422.

## Migrations

- Alembic (through Flask-Migrate), one change per migration: one
  table, column or index.
- Every generated migration is read in full before it is committed.
- No seed data in migrations; test data comes from test factories.
