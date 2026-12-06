# CI and deploy

Status: dev, e2e and CI are planned for P1. The user has server access;
the deploy workflow needs the secrets listed under "Secrets set by the user".

## Three stacks, one recipe

Same Dockerfiles everywhere; only the compose file and env differ.

- **dev**, `make dev`: Vite :5173 (hot reload), Flask :8000 (reload),
  Postgres :5432 on 127.0.0.1 only, code mounted.
- **e2e**, `make e2e`: prod images built once, throwaway db (tmpfs),
  Playwright runs against them.
- **prod**, `deploy.sh`: `deploy/compose.yaml`, images from GHCR.

Prod rules (`deploy/compose.yaml`):
- Images from GHCR, tagged by commit SHA (never `latest`).
- Services web (nginx), api (gunicorn), db (Postgres 18).
- Named volumes `pgdata` and `uploads`.
- Only web is published, on the port given in `.env` (default 11011).
- Health checks on all three; `restart: unless-stopped`; memory/cpu limits.
- `.env` is read from the server, never from the image.

## Makefile targets

- `make dev`: start the dev stack.
- `make check`: lint + unit tests, backend and frontend (also run by CI).
- `make e2e`: build prod images once, run Playwright against them.

## CI on pull requests

GitHub Actions, one workflow per concern in `.github/workflows/`.

| Job      | Does                                                |
|----------|-----------------------------------------------------|
| backend  | lint, type check, unit tests, coverage >= 80        |
| frontend | lint, type check, unit tests, coverage >= 70        |
| image    | build both images, then Playwright e2e on them      |

- `main` is protected: PR only, squash merge, branch up to date.
- Required checks: `backend`, `frontend`, `image`.
- Protection is turned on at the end of P1, once the checks exist.
- Pinned action versions and base images; least-privilege `permissions`.

## On main (after merge)

1. Build and push images to GHCR, tagged with the commit SHA.
2. Deploy: manual workflow `deploy` (Actions > deploy > Run workflow, input
   = full commit SHA on main). Job runs in environment `production`, so the
   required reviewer approves first. It copies `deploy/compose.yaml` and
   `deploy.sh` to `DEPLOY_PATH`, logs the server in to GHCR with the job's
   `GITHUB_TOKEN` (packages stay private, logout afterwards), and runs
   `deploy/deploy.sh <sha>`.

`deploy.sh` steps:
1. Take a lock (`flock`); stop if another deploy runs.
2. Check `.env` exists and has every required name.
3. Pull the images for `<sha>`.
4. Back up the db (`pg_dump`, keep the last N).
5. Run migrations.
6. Start the new containers.
7. Health check: `/api/health` must return 200 and show `<sha>`.
8. If unhealthy: roll back to the previous release (images + `.env`
   unchanged) and exit non-zero so the job fails.

Previous release SHA is saved in `deploy/.release` on the server.
Down-migrations are not run on rollback; migrations must be backward
compatible for one release. Rollback restores the old images only; the
database stays migrated. To restore data too, in `DEPLOY_PATH` on the server
(stop api first; clear the schema before a full restore):
`gunzip -c backups/<file>.sql.gz | docker compose --env-file .env -f deploy/compose.yaml exec -T db psql -U promptgram promptgram`
`<file>` is the backup taken just before that deploy.

The server's SSH host key is pinned: the environment variable
`DEPLOY_KNOWN_HOSTS` holds its public key line; the job uses
StrictHostKeyChecking=yes.

## Secrets

- The real `.env` lives only on the server. The repo has `.env.example`
  with names and no values.
- No secret is ever committed or printed in logs.

## Secrets set by the user

In the GitHub environment `production` (it can require approval):
- `SSH_PRIVATE_KEY`: deploy key, its public half is on the server.
- `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_PATH`: where `deploy.sh` runs.

On the server: Docker and Compose, port 11011 free (`WEB_PORT`), and the
real `.env` in `DEPLOY_PATH`. The deploy job is added once these are set.

ADRs: [0030](decisions/0030-images-tagged-by-commit-sha.md),
[0031](decisions/0031-no-down-migrations-on-rollback.md),
[0032](decisions/0032-deploy-by-ssh-push.md).
