# Requirements

PromptGram is a small social web app for sharing AI prompts.
Members post prompts that work well with AI models and learn
from each other's. This file is the source of truth for scope.

## Roles

- **Visitor**: not logged in. Can open /login and /register only.
- **Member**: logged in. Can use everything else.
- **Author**: the member who created a post or comment.

## User stories

Each story has acceptance criteria (AC). A story is done when
every AC has a passing test and the e2e journey passes.

### Accounts

**US-01 Register.** As a visitor, I create an account.
- Username 3-30 chars (letters, digits, `_`), unique, case-insensitive.
- Email valid and unique, case-insensitive.
- Password at least 8 chars; stored only as a scrypt hash.
- Duplicate username or email -> 409 with a clear message.
- On success I am logged in and land on the feed.

**US-02 Log in.** As a visitor, I log in with username or email.
- Either identifier works with the same password.
- Wrong identifier or password -> 401, same message for both.
- A member who opens /login or /register goes to the feed.

**US-03 Stay logged in.** As a member, I stay logged in.
- Session is a signed, HttpOnly cookie valid for 7 days.
- Reloading any page keeps me logged in.

**US-04 Log out.** As a member, I log out.
- The cookie is cleared; member pages send me to /login.

### Posts

**US-05 Publish a post.** As a member, I share a prompt.
- Title (1-120), prompt (1-10000) required; model (0-60) and
  description (0-2000) optional.
- Invalid body -> 422 with the field that failed.
- More than 10 posts in a minute -> 429.
- The new post shows at the top of the feed.

**US-06 Edit or delete my post.** As the author, I change it.
- Only the author may edit or delete; others get 403.
- An edited post shows when it was edited.
- Deleting removes its attachments, likes and comments.

**US-07 Attach files.** As the author, I add images or files.
- 0-4 attachments per post, each at most 5 MB.
- The real type is read from the bytes, not the name.
- Allowed: images JPEG, PNG, GIF, WebP (shown inline); files
  PDF, and plain text (.txt, .md, .csv, .json) when the bytes
  are valid UTF-8 with no NUL. Anything else is blocked.
- A 5th file, a file over 5 MB or a blocked type -> 422.
- More than 20 uploads in a minute -> 429.
- Images show inline; other files show as a download link.

**US-08 Copy a prompt.** As a member, I copy a prompt.
- One click copies the whole prompt text.
- Works on plain HTTP (no secure context needed).

### Discover

**US-09 Browse the feed.** As a member, I see recent posts.
- Newest first, 20 per page, "Load more" by cursor.
- Each card shows author, title, model, like and comment
  counts (computed, never stored).
- An empty feed shows an empty state, not an error.

**US-10 Open a post.** As a member, I see one post in full.
- Unknown post id -> a not found page (404).

**US-11 View a profile.** As a member, I see a member's page.
- /u/:username lists that member's posts, newest first.
- Unknown username -> a not found page (404).

### Interact

**US-12 Like a post.** As a member, I like or unlike a post.
- One like per member and post; liking twice changes nothing.
- The button flips at once and flips back if the call fails.

**US-13 Comment.** As a member, I comment on a post.
- Body 1-1000 chars; comments oldest first.
- Only the comment's author may delete it; others get 403.
- More than 30 comments in a minute -> 429.

**US-14 Edit a comment.** As a member, I fix my own comment.
- Same body rules as adding; only the author may edit, others
  get 403.
- An edited comment shows that it was edited; saving the same
  text does not mark it edited.
- Edits share the 30 comments a minute limit.

**US-15 Follow a member.** As a member, I follow other members
and read a feed of only their posts.
- Follow and unfollow are idempotent; nobody follows themselves.
- A profile shows its follower and following counts and whether
  I follow it.
- The "Following" feed shows only posts by members I follow,
  newest first; following nobody shows an empty list.

**US-17 Bookmark a post.** As a member, I save other members'
prompts to find them later.
- Saving or unsaving twice changes nothing; my own post -> 422.
- My saved list shows only my bookmarks, newest saved first.
- Nobody else sees what I saved or how often a post was saved.

## Cross-cutting rules

- A visitor who opens a member page goes to /login, then back
  to the page they wanted.
- Every change sends the CSRF token; missing or wrong -> 403.
- Checks run in this order: CSRF, login, limit, found, owner,
  body.
- API JSON is snake_case; errors are `{code, message}`.
- Any unknown route shows a not found page.

## Out of scope (v1.0.0)

Notifications, search, password reset, email
verification, admin tools.
