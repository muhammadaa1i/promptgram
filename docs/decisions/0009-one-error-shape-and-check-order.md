# 0009 One error shape and one check order

- Status: accepted, 2026-12-06
- Context: the client needs stable errors; tests need a predictable
  answer when several checks fail at once.
- Decision: all errors are `{code, message}` plus `field` on 409/422.
  Checks run CSRF, login, limit (decorators), then found, owner, body
  (inside the service). Services raise domain errors; one handler maps
  them to statuses.
- Why: the first failing check decides, so "not your post and bad
  body" is always 403, and a stranger never learns more than needed.
- Consequences: codes are a contract (listed in `api.md`); renaming
  one is a breaking change.
