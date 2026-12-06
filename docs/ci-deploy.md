# CI and deploy

Status: dev, e2e and CI are planned for P1. **Deploy is BLOCKED** until the
user has SPM server access.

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
- Only web is published, on the port given in `.env` (default 8100).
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
2. Deploy job: SSH to the server, run `deploy/deploy.sh <sha>`.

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
compatible for one release.

## Secrets

- The real `.env` lives only on the server. The repo has `.env.example`
  with names and no values.
- The SSH private key is a secret of the GitHub environment `production`,
  set by the USER. Environment protection can require approval.
- Also set by the user: `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_PATH`.
- No secret is ever committed or printed in logs.

## BLOCKED until server access

Needs from the user: server host and user, a deploy SSH key pair, Docker
and Compose on the server, a free port (default 8100), and a place for
`.env`. Until then CI and e2e run; the deploy job is not added.

ADRs: [0030](decisions/0030-images-tagged-by-commit-sha.md),
[0031](decisions/0031-no-down-migrations-on-rollback.md).
