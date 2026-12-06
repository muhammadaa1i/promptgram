# 0012: MSW for API tests in the frontend

Status: accepted (PM, 2026-12-06)

## Context
The API client and every hook and page that calls it need unit tests
without a running backend. The client's job is real HTTP: relative URLs,
headers, status codes, bodies.

## Decision
Mock Service Worker (`msw`, node mode) in Vitest. Handlers live in the
test, written against the answer shapes of docs/api.md. Unhandled requests
fail the test. Browser journeys stay with Playwright on the real stack.

## Why
The code under test runs unchanged (real `fetch`, real client), so a test
catches a wrong header or a wrong status mapping that a `vi.mock` of the
client would hide. One handler list serves client, hook and page tests.

## Rejected
`vi.mock` of `api/client.ts` (tests pass whatever the client does), a
hand-rolled `fetch` stub (repeats what MSW already does), a real test
server (that is Playwright's job, see testing.md).
