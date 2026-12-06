# 0030. Images are tagged by commit SHA

Status: accepted

## Context
Deploy and rollback must name an exact build. A moving tag such as
`latest` hides what runs and makes rollback guesswork.

## Decision
CI tags every image pushed to GHCR with the full commit SHA. `latest` is
never used for deploys. `deploy.sh <sha>` pulls that tag, and
`/api/health` reports the same SHA.

## Consequences
- Any release is reproducible and can be re-deployed by SHA.
- Rollback = deploy the previous SHA, kept in `deploy/.release`.
- The registry grows; old tags are pruned by a later cleanup job.
