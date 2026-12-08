# 0041 Login throttle per client IP

- Status: accepted, 2026-12-06. Limit raised to 10 by 0043.
- Context: `POST /auth/login` had no limit, so a script could guess
  passwords as fast as argon2 would hash them. The write limits (ADR
  0040) are keyed by member, but a failed login usually has no member.
- Decision: a `login_failures` table (ip, time). Each 401 from login
  adds one row, committed on its own before the error is answered.
  Before the body is read, the route counts this IP's failures in the
  last 60 s, under a per-IP advisory lock (two-key form
  `(41, hashtext(ip))`, so it never meets the member locks). At 5 it
  answers 429 `rate_limited` with `Retry-After`, even when the
  password is right; otherwise the 6th guess would still show whether
  it was correct. A success neither counts nor clears failures. The
  429 and a bad body (422) record nothing. Each insert prunes this
  IP's expired rows through the `(ip, created_at)` index.
- Client IP: `request.remote_addr`. Behind nginx, `PROXY_HOPS=1` makes
  ProxyFix take the last `X-Forwarded-For` entry, which nginx appends
  (`$proxy_add_x_forwarded_for`), so a client can't spoof it with an
  extra header entry. The default 0 trusts no header, so a backend
  reached directly can't be fooled either. The backend port is not
  published in prod. A value that is not an IP (a proxy passing a
  bad header on) falls into one shared bucket (`::`) instead of a 500,
  so it can't dodge the limit; an IPv6 zone id is dropped.
- Why not per account: an attacker could then lock any member out by
  failing on purpose. Per IP blocks only the guesser (and other people
  behind the same NAT, for at most a minute).
- Consequences: one small insert per failed login. Still no Redis.
