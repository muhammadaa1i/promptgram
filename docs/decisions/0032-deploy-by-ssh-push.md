# 0032. Deploy by SSH push from CI

Status: accepted

## Context
One server, one app. Options: CI pushes over SSH; the server pulls on a
timer (cron, watchtower); a self-hosted Actions runner on the server.

## Decision
The deploy job SSHes to the server and runs `deploy/deploy.sh <sha>`.
The key is a secret of the GitHub environment `production`, which can
require approval. The key may only run the deploy (restricted user).

## Consequences
- Job status, logs and approval gates stay in GitHub.
- Needs inbound SSH and a stored key; limit the key to a deploy user.
- Pull-based deploy needs no inbound access but loses those gates; revisit
  if the SSH key becomes a concern.
- A runner on the production host widens the blast radius; rejected.
