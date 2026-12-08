#!/usr/bin/env bash
# Restore a backup made by backup.sh (a backups/manual-... folder) or a single
# backups/pre-deploy-*.sql.gz file (database only).
#   Usage: bash restore.sh <backup>
# Asks for the word "restore", loads the dump into a scratch database (a bad
# dump stops here, nothing changed), stops api and web, replaces the
# database inside the db container, optionally unpacks the
# uploads, then starts the stack. Run it in the folder with compose.yaml and
# .env (normally ~/promptgram). It deletes the current data.
set -euo pipefail
umask 077

cd "$(dirname "$0")"

say() { printf '%s\n' "$*"; }
die() { say "FAIL: $*"; exit 1; }

target=${1:-}
[ -n "$target" ] || die "usage: bash restore.sh <backups/manual-... folder or pre-deploy-*.sql.gz>"
if [ -d "$target" ]; then
  dump="$target/db.sql.gz"
  uploads="$target/uploads.tar.gz"
else
  dump=$target
  uploads=""
fi
[ -f "$dump" ] || die "no database dump at $dump"
gzip -t "$dump" || die "$dump is not a valid gzip file"
if [ -n "$uploads" ] && [ -f "$uploads" ]; then
  gzip -t "$uploads" || die "$uploads is not a valid gzip file"
  # backup.sh archives always list at least "./"; an empty listing is not a tar
  # file, and unpacking it would still empty the uploads folder first.
  [ -n "$(tar -tzf "$uploads" 2>/dev/null | head -n 1)" ] \
    || die "$uploads is not a tar archive"
else
  uploads=""
fi

# Rootless Docker needs its context in non-interactive ssh sessions.
if docker context ls --format '{{.Name}}' 2>/dev/null | grep -x rootless >/dev/null; then
  docker context use rootless >/dev/null
fi
[ -f compose.yaml ] || die "compose.yaml not found in $(pwd)"
[ -f .env ] || die ".env not found in $(pwd)"
docker compose ps --status running --services 2>/dev/null | grep -x db >/dev/null \
  || die "the db container is not running (docker compose up -d db)"

say "This DELETES the current database and replaces it with: $dump"
printf 'Type the word restore to continue: '
read -r answer || answer=""
[ "$answer" = restore ] || die "not confirmed, nothing was changed"

restore_uploads=no
if [ -n "$uploads" ]; then
  printf 'Also replace the uploaded files with %s? (yes/no): ' "$uploads"
  read -r answer || answer=""
  [ "$answer" = yes ] && restore_uploads=yes
fi

# The dump goes into a scratch database first: a dump that is a valid gzip but
# not loadable SQL must fail here, with the live database and the site untouched.
say "checking the dump in a scratch database"
scratch_db() {
  docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d postgres \
    -v ON_ERROR_STOP=1 -q -c "DROP DATABASE IF EXISTS \"${POSTGRES_DB}_restore\" WITH (FORCE)" \
    '"$1"
}
# shellcheck disable=SC2016 # the ${...} must expand inside the db container
scratch_db '-c "CREATE DATABASE \"${POSTGRES_DB}_restore\""'
if ! gunzip -c "$dump" | docker compose exec -T db sh -c \
  'psql -U "$POSTGRES_USER" -d "${POSTGRES_DB}_restore" -v ON_ERROR_STOP=1 -q -o /dev/null'; then
  scratch_db ''
  die "the dump could not be loaded, nothing was changed"
fi

say "stopping api and web"
docker compose stop api web
# From here on, any failure starts api and web again before the script ends.
trap 'say "FAIL: a restore step failed; starting api and web again, check the database and uploads"; docker compose up -d api web || true' ERR

say "replacing the database"
docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d postgres -v ON_ERROR_STOP=1 -q \
  -c "DROP DATABASE IF EXISTS \"$POSTGRES_DB\" WITH (FORCE)" \
  -c "ALTER DATABASE \"${POSTGRES_DB}_restore\" RENAME TO \"$POSTGRES_DB\""'

if [ "$restore_uploads" = yes ]; then
  say "unpacking uploads"
  docker compose run --rm --no-deps -T --entrypoint sh api -c \
    'find /data/uploads -mindepth 1 -delete && tar -xzf - -C /data/uploads' < "$uploads"
fi

trap - ERR
say "starting the stack"
docker compose up -d --wait --wait-timeout 120
say "restored from $target (uploads: $restore_uploads)"
