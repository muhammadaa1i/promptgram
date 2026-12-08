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
- README with screenshots, setup and test commands (#59).
- Dependabot version updates for pip, npm, Docker, Docker Compose and
  GitHub Actions (#61).
- Security review of the course checklist (Phase 6) in `docs/STATUS.md`
  (#63).
- Playwright browser tests for the running stack: register and log in, a
  wrong password, a guest redirect, a post, a like and a comment, and a
  phone width. They refuse any `E2E_BASE_URL` that is not `localhost` or
  `127.0.0.1` unless `E2E_ALLOW_REMOTE=1` (#66, #87).
- CI image job: prints the image sizes and fails when `api` is over 250 MB
  or `web` over 80 MB, and runs the Playwright tests against the stack;
  `docs/testing.md` describes it (#67).
- `deploy/backup.sh` and `deploy/restore.sh`: a database dump and an
  uploads archive, and a restore that asks for confirmation first (#69).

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
- The `api` image runs on `python:3.12-alpine` with packages copied from a
  separate build stage: 261 MB down to 132 MB (#65).
- Uploads: a refused file now answers `415 unsupported_file_type`, a file
  over 5 MB `413 file_too_large` and a fifth file `409 attachment_limit`;
  the only text types are `.txt` and `.md` (`.csv` and `.json` are
  refused). The upload rows show a text for each case, and a full post
  does not stop the other files (#64, #85).
- Rate limits follow the spec: 10 failed logins per IP per minute (was 5),
  and every 429 is `{"error": {"code": "rate_limited", "message": "Too
  many requests"}}` with `Retry-After` (#86).
- `REGISTER_LIMIT_PER_MINUTE` (a whole number from 1 to 1000, default 5)
  sets the register limit; only `deploy/compose.e2e.yaml` raises it, to
  100, so the e2e tests can register many members from one IP (#89).

### Fixed

- nginx answers a body that is too large with the JSON `payload_too_large`
  error instead of its HTML page (#16).
- No sideways scroll on phones, and tap targets are at least 44 px (#34).
- The session is checked again when a page comes back from the browser
  back/forward cache (#35).
- A double click on delete no longer sends two DELETE requests, for posts
  and comments (#51).
- The frontend Docker build context leaves out `.env` files (#31).

### Security

- nginx sends `X-Content-Type-Options`, `X-Frame-Options`,
  `Referrer-Policy`, `Permissions-Policy` and a Content-Security-Policy on
  every response, and no longer shows its version (#60).
- The `api` and `migrate` containers run with a read-only root file
  system, all capabilities dropped and `no-new-privileges`; every service
  keeps at most 3 log files of 10 MB (#62).
- An upload's extension must match the type read from its bytes: a real
  PNG named `x.exe` is refused (#64).
- Registering is limited to 5 requests per IP per minute; every attempt
  counts, including failed ones (#86).
- Backups and other files made by `deploy.sh` are owner-only (mode 600,
  folders 700), and the Vite dev server listens on `127.0.0.1` only (#68).
- `deploy/backups/` is in `.gitignore`, so a database dump with password
  hashes cannot be committed by mistake (#90).

[Unreleased]: https://github.com/muhammadaa1i/promptgram/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/muhammadaa1i/promptgram/releases/tag/v1.0.0
