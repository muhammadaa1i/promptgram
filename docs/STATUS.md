# Status

## Security review, 2026-12-08 (course Phase 6)

Checklist: course `07-security.md`, section 6. Code reviewed at main
`5f5e5c6`. Backend unit tests: 497 passed (e2e not run, RAM).
Live checks: the real Docker images behind nginx, a throw-away Postgres,
and a probe script (cookies, CSRF header, multipart uploads).

Result of the 12 items: 5 pass, 2 partly, 3 fail (one of them fixed in
PR #60), 1 needs the server, 1 done as a prompt run (see the end).

| # | Item | Verdict | Proof |
|---|---|---|---|
| 1 | Every write endpoint: login, CSRF, ownership, tests | PASS | Live: 12 write endpoints, each refused without the CSRF token and when logged out; bob cannot edit or delete alice's post, comment or attachment. Tests: `tests/auth/test_csrf.py` and the per-slice tests. |
| 2 | No `password_hash`, no other user's email | PASS | Live read sweep of every GET; `AuthorOut` and `ProfileOut` have no email field (`users/presenters.py`). |
| 3 | Upload tests | PARTLY | Wrong signature (exe bytes named .png), SVG, HTML, oversize, fifth file, `../` in the name: all rejected or stored under a random name (live + tests). Deviation: a real PNG named `x.exe` is accepted and served as `image/png`, `inline`, `nosniff`. Course rule says the extension must match the type. Product decision, not changed. |
| 4 | No secret in repo or history | PASS | GitHub secret scanning on, 0 alerts. `git log -p` search: only dev/e2e dummy values and `.env.example` placeholders. |
| 5 | CodeQL | FAIL | Not enabled (repo is public, so it is free). Owner setting. |
| 6 | Actions GitHub-owned and SHA-pinned | PASS | All of `.github/workflows/*.yml`. Gap: repo setting `allowed_actions` is `all`, not "GitHub only" (owner setting). |
| 7 | Headers on `/`, `/api/health`, media | FAIL on main, fixed in #60 | On main none of the 5 headers were sent and nginx showed its version. #60 adds them in all locations; `smoke.sh` now checks `/`, an asset, `/api/health` and a 404. Browser run under the new CSP: app loads, uploaded image displays, no violations. |
| 8 | Only `web` publishes a port | PASS | `deploy/compose.yaml`; confirmed with `docker inspect` (db: no ports). Server `docker compose ps` not run. |
| 9 | Containers non-root | PARTLY | `api` runs as uid 10001 (live `id`). `web`: nginx master is root (stock `nginx:alpine`). Needs `nginxinc/nginx-unprivileged` and a port change; not a cheap fix. |
| 10 | Server `.env` mode 600, no CHANGE_ME, key >= 32 | N/A (server) | Code side passes: `deploy.sh` does `chmod 600`, rejects CHANGE_ME and a short key; `settings.py` rejects both too. Repo has only `deploy/.env.example`. |
| 11 | Dependabot alerts | FAIL | Alerts and security updates are disabled and there was no `dependabot.yml`. #61 adds version updates; the alerts switch is an owner setting. |
| 12 | Independent AI review, prompt "Security review" | DONE | Part B prompt run in a fresh session (course `docs/prompts.md`), with every route read in the code. 4 new findings, listed in "AI prompt review" below. |

### Extra checks asked by PM
- Secrets in git history: none (see 4).
- Docker images: `api` non-root; `web` root (see 9).
- Cookie flags: `HttpOnly`, `SameSite=Lax`, path `/`, 7 days. `Secure` is
  off by default (accepted limit L-1, switch `SESSION_COOKIE_SECURE`).
  Name is `pg_session`, not `pg_session_<WEB_PORT>` (see below).
- CORS: no CORS headers are sent and no `flask-cors`; same-origin only. PASS.
- Also PASS: session is renewed at login, login errors are identical for
  unknown user and wrong password, login rate limit holds with a spoofed
  `X-Forwarded-For`, 500 answers carry no details.

### Pull requests
- #60 security headers and hidden nginx version (item 7).
- #61 `.github/dependabot.yml` (item 11).
- #62 api container hardening: read-only root, `cap_drop: ALL`,
  `no-new-privileges`, log limits. Proven with the real compose file:
  migrate and api start, 22 probe checks pass, uploads still written.
- #63 this section.

### Fixed after the review
The verdicts above are as of the review. Since then:
- Item 3 and "Extension must match the detected type": fixed in #64. The
  extension must match the type read from the bytes. Refusals now use the
  spec codes `415 unsupported_file_type`, `413 file_too_large` and
  `409 attachment_limit`, and the text types are `.txt` and `.md` only.
  The frontend shows them in #85.
- Item 7 (headers): fixed in #60.
- Item 11 (Dependabot): version updates added in #61. PM switched on
  Dependabot alerts and Dependabot security updates on 2026-12-08 (through
  the API, checked).
- Item 5 (CodeQL): PM switched on the default setup on 2026-12-08.
- Item 6 (actions): PM set the repo setting to GitHub-owned actions only on
  2026-12-08.
- AI review, register without a limit: fixed in #86 (5 per IP per minute,
  with a `register_attempts` table). The login limit is now 10 failed per
  minute, and the 429 text is the spec one.
- AI review, backups with the default umask: fixed in #68 (`umask 077`);
  `deploy/backups/` is also ignored by git since #90.
- AI review, Vite on all interfaces: fixed in #68 (`127.0.0.1:5173`).
- Also done since: slim `api` image (#65), Playwright e2e and the image
  size budget in CI (#66, #67, #87), `backup.sh` and `restore.sh` (#69).

### Not fixed, needs a decision
- `web` runs as root (unprivileged nginx image, port 8080 inside).
- `web` and `db` have no `read_only` / `cap_drop` (db needs its entrypoint).
- Base images are tags, not digests (Dependabot in #61 will then update them).
- Cookie name per port (course L-2): all apps on one host share cookies.
- Logs are not JSON lines with a request ID.
- Owner setting still open: environment `production` limited to `main`.

### Not verified
- Anything on the server: `docker compose ps`, `.env` mode, `id` in the
  running container, rootless Docker behaviour with #62.
- HTTPS and `Secure` cookie (no HTTPS yet).
- The 11th-post rate limit live (unit tests only).
- What CodeQL and Dependabot alerts report now (switched on 2026-12-08,
  results not read here). e2e now runs in CI (#66, #67).

### AI prompt review (course prompt "Security review", 2026-12-08)
Run in a fresh session with the course Part B prompt: every route, the
upload and media code, the Dockerfiles, the three compose files,
`deploy.sh` and the four workflows were read. Only findings that are new
compared with the table above are listed. No code was changed.

Confirmed again, nothing new: all 21 routes: the 12 writes have `csrf_required`,
16 routes have `login_required` (every one except `/csrf`, `/health`,
register, login, logout, which are public by design); counted in the code,
same as the live sweep;
workflows have least-privilege `permissions`, no `pull_request_target`,
no secret passed to an action, `image_tag` checked as a 40-char SHA and
as an ancestor of `main`; SSH uses a pinned host key. Dependencies:
`pip-audit` on `backend/requirements.txt` and `npm audit` on the
frontend lockfile both report 0 known vulnerabilities today.

| Severity | Where | Finding | Fix |
|---|---|---|---|
| Low | `backend/app/auth/routes.py:26`, `register.py` | `POST /auth/register` has no rate limit (course section 1: register 5/min per address). Anyone can create accounts in a loop; each costs an scrypt hash and a row, so it is spam and a CPU load. | Count registers per IP like `login_failures` (`write_events`-style table), 429 over 5/min. Needs a migration, so a separate task. |
| Low | `deploy/deploy.sh:118-123` | Pre-deploy backups (`backups/*.sql.gz`, with password hashes) are created with the shell default umask, not `600`. On a shared server other accounts can read them if the home folder allows it. `.env` is already `600`. | `umask 077` after `set -euo pipefail`, or `chmod 700 backups`. Cannot be tested without Docker/server, so not changed here. |
| Low | `deploy/compose.dev.yaml:33` | Vite dev server is published as `5173:5173` (all interfaces); the other dev ports use `127.0.0.1`. Anyone on the same network can reach the dev server with the source mounted. | `127.0.0.1:5173:5173`. Dev only. |
| Info | `backend/app/health/routes.py:11` | `/api/health` needs no login and shows the commit SHA and database state. The deploy check needs it, so it is by design; it only helps an attacker pick known bugs of that version. | Accept; mention in `docs/security.md`. |
