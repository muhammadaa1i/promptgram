# fe-001: React Router for routing

Status: accepted (frontend spec)

## Context
Seven screens, guards that redirect and come back, route params. The stack
is fixed to React + Vite + TanStack Query (no Next.js).

## Decision
React Router (data router, `createBrowserRouter`). Guards are layout routes
(`RequireMember`, `VisitorsOnly`) that wrap the pages.

## Why
Layout routes give guards in one place, `useParams` and `Navigate` cover
the rest, and it is the common choice with TanStack Query. No loaders: all
server data goes through TanStack Query so there is one cache.

## Rejected
TanStack Router: more type safety, but a second thing to learn for
seven screens. Hand-made routing: no.
