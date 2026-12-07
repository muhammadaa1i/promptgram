# AGENTS.md

Rules for every AI agent working in this repo. Read this file
and the docs it links before any change.

## Source of truth

- docs/requirements.md: what to build (user stories, AC).
- docs/architecture.md, docs/api.md, docs/data-model.md,
  docs/security.md: how the backend works.
- docs/frontend.md: screens, routes, client rules.
- docs/testing.md: how we test and the coverage gates.
- docs/ci-deploy.md: stacks, CI, deploy.
- docs/decisions/: why we chose what we chose (ADRs).

If code and docs disagree, stop and ask. Fix the docs in the
same PR when a decision changes.

## The loop (one task = one branch = one PR)

1. Pick one GitHub issue. Do only what it asks.
2. Read the docs it touches.
3. Post a short plan on the issue; wait for approval.
4. Write the failing tests first, then the code.
5. Run `make check` (lint + unit, both sides) until green.
6. Push the branch, open a PR that links the issue.
7. CI must be green. A second reviewer (AI + human) approves.
8. Squash merge into main. Verify the result.

Changes asked in review go back to step 4.

## Never

- Never touch production by hand. Deploys go through CI only.
- Never weaken a check: no skipped tests, no lowered coverage
  gates, no disabled lint rules, no `--no-verify`.
- Never commit secrets. The real .env lives on the server.
- Never point tests at a database whose name does not end
  in `_test`.
- Never push to main directly; main is protected.
- Never mix two issues in one PR.

## Style

- Small files with one job each; lines at most 80 chars.
- Backend: one folder per feature in app/ (routes, one module per
  use case, service, lookup, limit, schemas, models); features
  form a DAG; shared pieces in app/core/, which imports no feature;
  routes that would close a loop go in app/http/ (ADR 0042,
  tests/core/test_imports.py). No SQL in routes.
- Frontend: one component per file; all HTTP through the one
  typed client in src/shared/api/; no fetch in components. Code
  lives in src/features/<name>/ (api, components, hooks, lib,
  pages, index.ts); other features import only its index.ts.
  Allowed edges: docs/frontend.md section 2.
- Commit messages: Conventional Commits (`feat:`, `fix:`,
  `docs:`, `test:`, `chore:`, `ci:`).
