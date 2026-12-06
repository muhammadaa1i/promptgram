# 0003 CSRF token in the session, sent as a header

- Status: accepted, 2026-12-06
- Context: the cookie is sent automatically, so changes need CSRF
  protection; the React app is the only client.
- Decision: `GET /auth/csrf` returns a random token stored in the
  session; every POST/PUT/PATCH/DELETE sends `X-CSRF-Token`; compared
  in constant time; checked first, before login. Login and register
  rotate it.
- Why: simple, no extra library, also blocks login CSRF;
  `SameSite=Lax` alone is not enough on plain HTTP.
- Consequences: the client fetches the token once per session and
  after logout (login and register answers include the new token).
