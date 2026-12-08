# CI and deploy

Status: dev, e2e, CI and the deploy workflow follow the SPM course template
(05-cicd-and-deployment). The server steps are listed under "Secrets and server".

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
- Only web is published, on `WEB_PORT` from `.env` (written by deploy.sh).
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

1. `image.yml` publish job pushes `ghcr.io/<owner>/<repo>/api:<sha>` and
   `.../web:<sha>` (lower case, SHA tag, never latest).
2. Deploy: workflow `deploy` (environment `production`, so the required
   reviewer approves first). Two ways in, same inputs (`image_tag` = full SHA
   of a main commit):
   - automatic: `image.yml` calls it after `publish`, only when the repo
     variable `AUTO_DEPLOY` is `true`. Unset it (or set anything else) to turn
     the automatic deploy off. The approval still applies.
   - manual: Actions > deploy > Run workflow with `image_tag`. Use an older
     SHA to roll back.
   Concurrency group `deploy-production`, a running deploy is never cancelled.
3. The job checks the SHA is on main, writes the key and the pinned host key
   (`StrictHostKeyChecking yes`), copies `deploy/compose.yaml` and
   `deploy/deploy.sh` to `~/promptgram` (nothing else; no source on the
   server), runs `deploy.sh` over ssh with the job's `GITHUB_TOKEN` on stdin,
   then checks from outside that `http://HOST:PORT/api/health` is `ok` with
   the SHA (10 tries) and that `/` returns 200 with a title. It always
   deletes the key afterwards.

`deploy.sh` (in `~/promptgram`, inputs `IMAGE_REPO IMAGE_TAG WEB_PORT
GHCR_USER` + token on stdin):
1. Lock (`flock`, waits up to 120 s). Uses `docker context rootless` if it exists.
2. Validate the inputs (40-hex tag, port 1024-65535, lower-case repo).
3. Check `.env`: exists, `POSTGRES_USER/DB/PASSWORD` and `SECRET_KEY` set, no
   `CHANGE_ME`, `SECRET_KEY` >= 32 chars; `chmod 600`. Messages name the
   variable, never the value.
4. Remember the old `IMAGE_TAG` as the previous release; rewrite only the
   `IMAGE_REPO`, `IMAGE_TAG` and `WEB_PORT` lines of `.env`.
5. `docker login`, pull api and web, logout.
6. Back up the db to `backups/pre-deploy-<UTC>-<prev7>.sql.gz` (skipped on the
   first deploy, fails the deploy if empty, keeps the newest 5).
7. Start db, run migrations (`migrate` service), start everything.
8. Health: `/api/health` must show the new SHA.
9. On any failure: print `docker compose ps` and the last 50 log lines of api
   and web, restore the previous `IMAGE_TAG`, start it, exit non-zero.
10. On success: append to `releases.log`, `docker image prune -af`, print
    disk use and quota.

Down-migrations are not run on rollback; migrations must be backward
compatible for one release. Rollback restores the old images only; the
database stays migrated. To restore data too, copy `deploy/backup.sh` and
`deploy/restore.sh` to `~/promptgram` with `scp` (they are not part of the
automatic deployment):
- `bash backup.sh` makes `backups/manual-<UTC>/` with `db.sql.gz` and
  `uploads.tar.gz` and prints the sizes.
- `bash restore.sh backups/manual-<UTC>` (or a `pre-deploy-*.sql.gz` file,
  database only) asks for the word `restore`, stops api and web, recreates
  the database, loads the dump, optionally unpacks the uploads (second
  question), and starts the stack. It deletes the current data.
Backups sit on the same server: download a manual one before a demo.

## Secrets and server

- The real `.env` lives only on the server (`~/promptgram/.env`, mode 600).
  `deploy/.env.example` is the template: copy it with `scp`, replace every
  `CHANGE_ME`. Never commit or paste it.
- GitHub environment `production` (deployment branch rule: `main` only,
  required reviewer = the project owner):
  - secret `DEPLOY_SSH_KEY`: private deploy key (public half in the server's
    `authorized_keys`, prefixed with `restrict`).
  - variables `DEPLOY_HOST` (`spm.iotserver.uz`), `DEPLOY_USER`,
    `DEPLOY_PORT_WEB` (the web port, e.g. 11011), `DEPLOY_KNOWN_HOSTS` (the
    server's `ssh-ed25519` host key line).
- Repo variable `AUTO_DEPLOY` = `true` turns on deploy after every merge.
- Server: rootless Docker with `docker context use rootless` done once,
  Compose, the web port free, only `compose.yaml`, `deploy.sh`, `.env`,
  `.deploy.lock`, `releases.log`, `backups/` in `~/promptgram`.
- No secret is ever committed or printed in logs.

ADRs: [0030](decisions/0030-images-tagged-by-commit-sha.md),
[0031](decisions/0031-no-down-migrations-on-rollback.md),
[0032](decisions/0032-deploy-by-ssh-push.md).
