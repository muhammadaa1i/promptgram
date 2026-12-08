# 0043 Register throttle per IP; limits and 429 text per the spec

- Status: accepted, 2026-12-08. Amends 0041 (login limit 5 -> 10).
- Context: the course spec (04-api.md, 01-requirements FR login AC4,
  07-security) asks for register 5/min and login 10 failed/min per
  client address, and a 429 `rate_limited` "Too many requests".
  Register had no limit, so a script could make accounts (an scrypt
  hash and a row each) or probe taken emails through 409s.
- Decision: a `register_attempts` table (ip, time), same shape and
  index as `login_failures`. After CSRF and before the body, register
  takes the per-IP advisory lock (ADR 0041), counts this IP's rows in
  the last 60 s, answers 429 at 5, else adds a row (pruning expired
  ones) and commits it on its own, so a later 409/422 rollback keeps
  it. Every attempt counts, success or not; the 429 records nothing.
  Login keeps counting only failures, now up to 10. Every 429 says
  "Too many requests" (the spec's text) with `Retry-After`.
- Why a separate table, not one shared with `login_failures`: merging
  means renaming a live table and adding a kind column for no gain.
- Consequences: one small insert per register request. Members behind
  one NAT share 5 registers a minute. Still no Redis.
- Later: the 5 comes from `REGISTER_LIMIT_PER_MINUTE` (default 5,
  1-1000). Only the e2e stack raises it, since all its tests register
  from one IP; prod and the backend tests keep 5.
