#!/usr/bin/env bash
# Deploy one release on the server. Runs in the folder that holds compose.yaml,
# deploy.sh and .env (normally ~/promptgram).
#
# Input (environment): IMAGE_REPO IMAGE_TAG WEB_PORT GHCR_USER
#   The registry token for GHCR_USER comes on stdin, never as an argument.
# Idempotent: running it twice with the same input changes nothing the second time.
# Exit 0 = new release healthy. Exit 1 = failed (rolled back when there was a
# previous release). For local dry runs only: SKIP_PULL=1 uses local images,
# SKIP_PRUNE=1 keeps unused images (the prune would delete them all).
set -euo pipefail
# Files made here (backups with password hashes, .env edits, logs) are owner-only.
umask 077

cd "$(dirname "$0")"
here=$(pwd)

say() { printf '%s\n' "$*"; }
die() { say "FAIL: $*"; exit 1; }

# --- 1. lock: one deployment at a time ---------------------------------------
exec 9>.deploy.lock
if command -v flock >/dev/null 2>&1; then
  flock -w 120 9 || die "another deployment is still running after 120 s"
fi

# Rootless Docker needs its context in non-interactive ssh sessions.
if docker context ls --format '{{.Name}}' 2>/dev/null | grep -x rootless >/dev/null; then
  docker context use rootless >/dev/null
fi

# --- 2. validate the input ---------------------------------------------------
IMAGE_REPO=${IMAGE_REPO:-}
IMAGE_TAG=${IMAGE_TAG:-}
WEB_PORT=${WEB_PORT:-}
GHCR_USER=${GHCR_USER:-}
[[ $IMAGE_TAG =~ ^[0-9a-f]{40}$ ]] || die "IMAGE_TAG must be a 40-character commit SHA"
if ! [[ $WEB_PORT =~ ^[0-9]+$ ]] || ((WEB_PORT < 1024 || WEB_PORT > 65535)); then
  die "WEB_PORT must be a number between 1024 and 65535"
fi
[[ $IMAGE_REPO =~ ^[a-z0-9][a-z0-9._/-]*$ ]] || die "IMAGE_REPO is missing or not lower case"

# --- 3. check .env (names only in messages, never values) --------------------
guide="STUDENT-GUIDE step 0.5"
[ -f .env ] || die ".env is missing in $here. Create it from deploy/.env.example ($guide)"
chmod 600 .env

envval() { grep -E "^$1=" .env | tail -n 1 | cut -d= -f2- || true; }

for name in POSTGRES_USER POSTGRES_DB POSTGRES_PASSWORD SECRET_KEY; do
  value=$(envval "$name")
  [ -n "$value" ] || die "$name is missing or empty in .env ($guide)"
  [ "$value" != CHANGE_ME ] || die "$name is still CHANGE_ME in .env ($guide)"
done
secret=$(envval SECRET_KEY)
((${#secret} >= 32)) || die "SECRET_KEY in .env must be at least 32 characters ($guide)"
unset secret

# --- 4. previous release, then write the three pipeline-owned lines ----------
PREV_TAG=$(envval IMAGE_TAG)

set_env() { # name value: replace the line, or add it; touch nothing else
  local tmp
  tmp=$(mktemp .env.XXXXXX)
  awk -v k="$1" -v v="$2" '
    index($0, k "=") == 1 { print k "=" v; found = 1; next }
    { print }
    END { if (!found) print k "=" v }' .env > "$tmp"
  chmod 600 "$tmp"
  mv "$tmp" .env
}

set_env IMAGE_REPO "$IMAGE_REPO"
set_env IMAGE_TAG "$IMAGE_TAG"
set_env WEB_PORT "$WEB_PORT"

# --- 5. pull -----------------------------------------------------------------
if [ "${SKIP_PULL:-0}" = 1 ]; then
  say "SKIP_PULL=1: using local images"
else
  if [ -n "$GHCR_USER" ]; then
    trap 'docker logout ghcr.io >/dev/null 2>&1 || true' EXIT
    docker login ghcr.io -u "$GHCR_USER" --password-stdin >/dev/null \
      || die "docker login to ghcr.io failed"
  fi
  # db is not pulled here: Compose pulls postgres only when it is missing, so
  # the shared server address does not hit Docker Hub's anonymous pull limit.
  docker compose pull api web || die "cannot pull the images for $IMAGE_TAG"
  docker logout ghcr.io >/dev/null 2>&1 || true
fi

health_ok() { # tag: /api/health must report this tag
  local body
  for _ in $(seq 1 30); do
    body=$(curl -fsS "http://127.0.0.1:$WEB_PORT/api/health" 2>/dev/null || true)
    case $body in *"$1"*) say "healthy: $body"; return 0 ;; esac
    sleep 3
  done
  return 1
}

fail_release() {
  say "FAIL: release $IMAGE_TAG did not come up: $1"
  docker compose ps -a || true
  docker compose logs --no-color --tail 50 api web || true
  if [ -n "$PREV_TAG" ] && [ "$PREV_TAG" != "$IMAGE_TAG" ]; then
    say "rolling back to $PREV_TAG"
    set_env IMAGE_TAG "$PREV_TAG"
    # Compose prefers the process environment over .env, so change it too.
    export IMAGE_TAG="$PREV_TAG"
    docker compose up -d --wait --wait-timeout 120 api web || true
    if health_ok "$PREV_TAG"; then say "rolled back to $PREV_TAG"; else say "ROLLBACK ALSO UNHEALTHY"; fi
  else
    say "no previous release to roll back to"
  fi
  exit 1
}

# --- 6. backup (skipped on the first deployment) -----------------------------
mkdir -p backups
if docker compose ps --status running --services 2>/dev/null | grep -x db >/dev/null; then
  dump="backups/pre-deploy-$(date -u +%Y%m%dT%H%M%SZ)-${PREV_TAG:0:7}.sql.gz"
  if ! docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' | gzip > "$dump"; then
    rm -f -- "$dump"
    die "database backup failed, nothing was changed"
  fi
  [ "$(wc -c < "$dump")" -gt 200 ] || { rm -f -- "$dump"; die "database backup is empty, nothing was changed"; }
  say "backup: $dump"
  # newest 5 stay (names sort by UTC time)
  find backups -maxdepth 1 -name 'pre-deploy-*.sql.gz' | sort -r | tail -n +6 | xargs -r rm --
fi

# --- 7-9. database, migrations, roll out -------------------------------------
docker compose up -d --wait --wait-timeout 120 db || fail_release "database"
docker compose run --rm migrate || fail_release "migration"
docker compose up -d --wait --wait-timeout 120 --remove-orphans || fail_release "containers"
health_ok "$IMAGE_TAG" || fail_release "/api/health does not show $IMAGE_TAG"

# --- 11. success -------------------------------------------------------------
printf '%s %s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$IMAGE_TAG" >> releases.log
[ "${SKIP_PRUNE:-0}" = 1 ] || docker image prune -af >/dev/null || true
docker system df || true
quota -s 2>/dev/null || true
say "deployed $IMAGE_TAG (previous: ${PREV_TAG:-none})"
