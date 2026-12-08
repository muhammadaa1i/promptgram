# Changelog

All notable changes to PromptGram are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [Semantic Versioning](https://semver.org/). PR numbers point to
<https://github.com/muhammadaa1i/promptgram/pulls>.

## [Unreleased]

## [1.0.0] - TBD (the date of the release tag)

First release: every story in `docs/requirements.md` is built, tested and
ready to deploy.

### Added

- Specs first: requirements, testing, CI and deploy, frontend, backend
  (architecture, API, data model, security, ADRs) and the agent rules
  in `AGENTS.md` (#1-#5, #12).
- Accounts: register, log in with username or email, log out, and a signed
  7-day session cookie; scrypt password hashes; CSRF token on every change
  (#13).
- Posts, the newest-first feed with cursor paging, and member profiles
  (#14).
- Attachments: up to 4 per post, 5 MB each, file type read from the bytes,
  media download and request body size caps (#15).
- Likes and comments, with counts computed in the query (#25).
- A login throttle per client IP (#28).
- Backend skeleton with `GET /api/health`, Alembic migrations, a pytest
  guard that refuses any database not ending in `_test`, and the
  Dockerfile (#8).
- Frontend: Vite + React + TypeScript scaffold, router with a not found
  page, and the typed API client with CSRF and error mapping (#6, #7, #9).
- Frontend screens: session, route guards and header; login, register and
  logout; feed with "Load more"; post page with copy prompt and delete;
  new and edit post forms; profile page (#17-#24).
- Frontend attachments: shown on the post page, uploaded on the edit page
  and picked when creating a post (#26, #32, #33).
- Frontend likes with an optimistic update that rolls back on failure
  (#47).
- Frontend comments: read with paging, add and delete (#48, #49).
- CI: backend, frontend and image workflows, the dev and e2e compose files
  and the Makefile (#11).
- Deploy: production compose file, `deploy.sh` (lock, input checks, backup,
  migrate, health check), images on GHCR tagged by commit SHA, and the
  manual `deploy` workflow with environment approval (#30).
- An `AUTO_DEPLOY` repo variable that turns on a deploy after every merge
  to `main` (#54).

### Changed

- Post and upload limits count write events instead of rows (#27).
- Deploy follows the SPM course template: secret and variable names, image
  names, the `.env` contract, five backups kept and a health check from
  outside (#54).
- `GET /api/health` returns `{status, version, db}` and answers 503 when the
  database is down; the env names are `SESSION_COOKIE_SECURE`,
  `MAX_UPLOAD_MB` and `LOG_LEVEL`, and a bad value stops the app at start
  (#55, #58).
- API contract follows the template: errors are
  `{"error": {"code", "message", "fields"}}`, the CSRF header is
  `X-CSRFToken`, login takes `identifier`, posts use `description`,
  `edited` and `updated_at`, and `model` is optional (#56, #57).
- Backend code is split into one folder per feature and one job per module
  (SOLID); the frontend is split the same way into feature folders with
  import edge rules, a split API client and shared form, paging and dialog
  helpers (#36-#39, #41-#46, #50-#53).
- API docs corrected after a contract audit (#29).
- Removed placeholder `.gitkeep` files and a duplicate `.gitattributes`
  (#40).

### Fixed

- nginx answers a body that is too large with the JSON `payload_too_large`
  error instead of its HTML page (#16).
- No sideways scroll on phones, and tap targets are at least 44 px (#34).
- The session is checked again when a page comes back from the browser
  back/forward cache (#35).
- A double click on delete no longer sends two DELETE requests, for posts
  and comments (#51).
- The frontend Docker build context leaves out `.env` files (#31).

[Unreleased]: https://github.com/muhammadaa1i/promptgram/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/muhammadaa1i/promptgram/releases/tag/v1.0.0
