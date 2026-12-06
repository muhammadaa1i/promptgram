#!/bin/bash
# Deploy one release on the server: bash deploy/deploy.sh <commit-sha>
# Layout in DEPLOY_PATH: .env (real secrets), deploy/compose.yaml, deploy/deploy.sh.
# Rolls back to deploy/.release (the last good release) if the new one is unhealthy.
set -euo pipefail
sha=${1:?commit sha}
root=$(cd "$(dirname "$0")/.." && pwd)
cd "$root"
REQUIRED="POSTGRES_PASSWORD SECRET_KEY"
KEEP_BACKUPS=${KEEP_BACKUPS:-7}

exec 9>deploy/.lock
if command -v flock >/dev/null; then flock -n 9 || { echo "another deploy is running"; exit 1; }; fi

[ -f .env ] || { echo "FAIL: $root/.env is missing"; exit 1; }
for name in $REQUIRED; do
  grep -Eq "^$name=.+" .env || { echo "FAIL: .env has no value for $name"; exit 1; }
done

dc() { docker compose --env-file "$root/.env" -f "$root/deploy/compose.yaml" "$@"; }
port=$(grep -E '^WEB_PORT=' .env | cut -d= -f2 || true); port=${port:-11011}
prev=$(cat deploy/.release 2>/dev/null || true)

healthy() { # sha
  for _ in $(seq 1 30); do
    body=$(curl -fsS "http://127.0.0.1:$port/api/health" 2>/dev/null || true)
    case "$body" in *"$1"*) echo "healthy: $body"; return 0 ;; esac
    sleep 3
  done
  return 1
}

rollback() {
  echo "FAIL: release $sha is unhealthy"
  if [ -n "$prev" ]; then
    echo "rolling back to $prev"
    IMAGE_TAG=$prev dc up -d --wait --wait-timeout 120 api web
    healthy "$prev" && echo "rolled back to $prev" || echo "ROLLBACK ALSO UNHEALTHY"
  else
    echo "no previous release to roll back to"
  fi
  exit 1
}

export IMAGE_TAG=$sha
[ "${SKIP_PULL:-0}" = 1 ] || dc pull api web
mkdir -p backups
if dc ps --status running --services 2>/dev/null | grep -qx db; then
  dc exec -T db pg_dump -U promptgram promptgram | gzip > "backups/$(date +%Y%m%d-%H%M%S)-before-$sha.sql.gz"
  ls -1t backups/*.sql.gz | tail -n +$((KEEP_BACKUPS + 1)) | xargs -r rm --
fi
dc up -d --wait --wait-timeout 120 db
dc run --rm migrate || rollback
dc up -d --wait --wait-timeout 120 api web || rollback
healthy "$sha" || rollback
echo "$sha" > deploy/.release
echo "deployed $sha (previous: ${prev:-none})"
