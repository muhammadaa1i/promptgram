# 0031. Rollback does not run down-migrations

Status: accepted

## Context
A down-migration can drop data. Rolling back under pressure is the worst
time to run one.

## Decision
Rollback redeploys the previous images only. The schema stays as
migrated, so every migration must work with the previous release too
(backward compatible for one release): add before use, drop only in a
later release.

## Consequences
- Rollback is fast and cannot lose data.
- Destructive changes take two releases (expand, then contract).
- The pre-deploy `pg_dump` backup remains the way to restore data.
