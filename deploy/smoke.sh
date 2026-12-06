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

# A body over nginx's 6 MB limit must come back as the api's JSON error,
# not nginx's HTML page.
out=$(mktemp)
code=$(head -c 7340032 /dev/zero | curl -sS -o "$out" -w '%{http_code}' \
  -X POST -H 'Content-Type: application/octet-stream' --data-binary @- \
  "$base/api/v1/posts")
body=$(cat "$out")
rm -f "$out"
case "$code:$body" in
  413:*'"code":"payload_too_large"'*) echo "ok: 7 MB body gives 413 JSON" ;;
  *) echo "FAIL: 7 MB body gave $code: $body"; exit 1 ;;
esac
