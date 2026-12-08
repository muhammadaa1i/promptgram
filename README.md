# PromptGram

PromptGram is a small social app for sharing AI prompts. People register,
post a prompt with its model and a description, attach up to four files,
browse a newest-first feed, and like and comment on each other's posts.

**Live URL:** TODO (added after the first deploy)

![The feed](docs/screenshots/feed.png)

## Features

- **Accounts:** register, log in with username or email, log out. The
  session is a signed, HttpOnly cookie that lasts 7 days.
- **Posts:** title, prompt, optional model and description. The author can
  edit or delete; others cannot.
- **Attachments:** 0 to 4 per post, 5 MB each. JPEG, PNG, GIF and WebP show
  inline; PDF and plain text files are download links. The type is read
  from the bytes, not the file name.
- **Feed:** newest first, 20 per page, "Load more" by cursor. Like and
  comment counts are computed, never stored.
- **Copy prompt:** one click, also on plain HTTP.
- **Likes:** one per member and post; the button flips at once and flips
  back if the call fails.
- **Comments:** 1 to 1000 characters, oldest first, only the author can
  delete.
- **Profiles:** `/u/<username>` lists one member's posts.
- **Safety:** CSRF token on every change, rate limits (posts, uploads,
  comments, logins), one JSON error shape `{code, message}`.
- **Phones:** no sideways scroll, 44 px tap targets.

The full list of stories and limits is in
[docs/requirements.md](docs/requirements.md).

| Login | Register |
| ----- | -------- |
| ![Login](docs/screenshots/login.png) | ![Register](docs/screenshots/register.png) |

| A post with likes and comments | Phone width |
| ------------------------------ | ----------- |
| ![A post](docs/screenshots/post.png) | ![Feed on a phone](docs/screenshots/feed-phone.png) |

## Stack

- **Frontend:** React 19, TypeScript, Vite, TanStack Query, React Router,
  react-hook-form with zod. Tests: Vitest and Testing Library.
- **Backend:** Flask, SQLAlchemy 2, Alembic, pydantic, gunicorn.
  Tests: pytest against a real Postgres.
- **Data:** Postgres 18; uploads on a volume.
- **Run and ship:** nginx, Docker Compose, GitHub Actions, GHCR images.

How the pieces fit: [docs/architecture.md](docs/architecture.md),
[docs/frontend.md](docs/frontend.md), [docs/api.md](docs/api.md),
[docs/data-model.md](docs/data-model.md),
[docs/security.md](docs/security.md). Why we chose them:
[docs/decisions/](docs/decisions/).

## Run it locally

You need Python 3.12+, Node 22.22+ (or 24.15+), and a Postgres you can
reach. Create an empty database first, for example `promptgram_dev`.

**1. API on :8000**

```sh
cd backend
python -m venv .venv
source .venv/bin/activate        # Linux and macOS
# .venv\Scripts\activate         # Windows (cmd or PowerShell)
pip install -r requirements-dev.txt
cp .env.example .env             # Windows cmd: copy .env.example .env
```

Edit `backend/.env`: set `DATABASE_URL` to your database and `SECRET_KEY` to
32 or more random characters
(`python -c "import secrets;print(secrets.token_hex(32))"`). With the venv
still active, run:

```sh
flask --app wsgi db upgrade
flask --app wsgi run --port 8000 --reload
```

Check it: open <http://localhost:8000/api/health>; it answers
`"status":"ok"`.

**2. Frontend on :4173** (a production build, like the real thing)

```sh
cd frontend
npm ci
npm run build
npm run preview
```

Open <http://localhost:4173>. The preview server sends `/api` to the Flask
API. For hot reload use `npm run dev` instead (:5173).

**Or everything in Docker:** `make dev` starts Vite on :5173, Flask on
:8000 and Postgres, with the code mounted.

## Tests

| What | Command | Needs |
| ---- | ------- | ----- |
| Everything, as CI runs it | `make check` | Docker for the backend half |
| Frontend: lint, types, tests, coverage >= 70% | `cd frontend && npm run check` | Node |
| Backend: lint | `cd backend && ruff check . && ruff format --check .` | the venv, active |
| Backend: tests, coverage >= 80% | `cd backend && pytest` | the venv, active, and `TEST_DATABASE_URL` (below) |
| Smoke test of the production images | `make e2e` | Docker |
| Browser tests (Playwright) | `cd frontend && npm run test:e2e` | A running stack at `E2E_BASE_URL` (default `http://localhost:4173`); other hosts need `E2E_ALLOW_REMOTE=1` |

Set `TEST_DATABASE_URL` to an empty database whose name ends in `_test`:
`export TEST_DATABASE_URL=postgresql+psycopg://user:pass@localhost:5432/promptgram_test`
(Linux and macOS) or `$env:TEST_DATABASE_URL = "..."` (PowerShell).

The backend tests refuse any database whose name does not end in `_test`
and never fall back to `DATABASE_URL`. Details and rules:
[docs/testing.md](docs/testing.md).

## CI and deploy

- Every pull request runs three required checks: `backend`, `frontend` and
  `image` (builds both production images, starts the stack, runs the smoke
  test). `main` is protected: PR only, squash merge.
- After a merge to `main`, the images are pushed to GHCR tagged with the
  commit SHA, never `latest`.
- Deploy is the `deploy` workflow: it needs the approval of the
  `production` environment, copies the compose file to the server over SSH,
  runs `deploy.sh` (backup, migrate, start, health check on the new SHA) and
  rolls back by deploying an older SHA. The automatic run after a merge is
  on only while the repo variable `AUTO_DEPLOY` is `true`.

All the details, secrets and server steps: [docs/ci-deploy.md](docs/ci-deploy.md).

## Working in this repo

One task is one issue, one branch, one PR. The rules for people and AI
agents are in [AGENTS.md](AGENTS.md). Release notes are in
[CHANGELOG.md](CHANGELOG.md).
