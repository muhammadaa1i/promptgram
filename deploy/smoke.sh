#!/bin/sh
# Smoke test of a running stack: sh deploy/smoke.sh <base-url> <commit>
set -eu
base=${1:?base url}
sha=${2:?commit sha}

health=$(curl -fsS "$base/api/health")
echo "health: $health"
case "$health" in
  *"$sha"*) ;;
  *) echo "FAIL: /api/health does not show commit $sha"; exit 1 ;;
esac

for path in / /posts/1; do
  body=$(curl -fsS "$base$path")
  case "$body" in
    *'id="root"'*) echo "ok: $path serves the app" ;;
    *) echo "FAIL: $path did not return the app"; exit 1 ;;
  esac
done
