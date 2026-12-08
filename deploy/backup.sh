#!/usr/bin/env bash
# Manual full backup: database dump (gzip) + the uploads volume (tar.gz) into
# backups/manual-<UTC timestamp>/. Prints the sizes. Run it in the folder that
# holds compose.yaml and .env (normally ~/promptgram). Copy it there with scp;
# it is not part of the automatic deployment. Restore with deploy/restore.sh.
set -euo pipefail
umask 077

cd "$(dirname "$0")"

say() { printf '%s\n' "$*"; }
die() { say "FAIL: $*"; exit 1; }

# Rootless Docker needs its context in non-interactive ssh sessions.
if docker context ls --format '{{.Name}}' 2>/dev/null | grep -x rootless >/dev/null; then
  docker context use rootless >/dev/null
fi

[ -f compose.yaml ] || die "compose.yaml not found in $(pwd)"
[ -f .env ] || die ".env not found in $(pwd)"
docker compose ps --status running --services 2>/dev/null | grep -x db >/dev/null \
  || die "the db container is not running, start the stack first"

dir="backups/manual-$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -p "$dir"
cleanup_on_error() { rm -rf -- "$dir"; }
trap cleanup_on_error ERR

# 1. database
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' \
  | gzip > "$dir/db.sql.gz"
[ "$(wc -c < "$dir/db.sql.gz")" -gt 200 ] || die "database dump is empty"

# 2. uploads volume, read through the api image (same volume, no extra image)
docker compose run --rm --no-deps -T --entrypoint tar api \
  -czf - -C /data/uploads . > "$dir/uploads.tar.gz"

trap - ERR
say "backup: $dir"
for f in db.sql.gz uploads.tar.gz; do
  printf '  %-15s %s bytes\n' "$f" "$(wc -c < "$dir/$f")"
done
