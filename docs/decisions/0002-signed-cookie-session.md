# 0002 Stateless signed cookie session

- Status: accepted, 2026-12-06
- Context: login must last 7 days in an HttpOnly signed cookie; the
  spec has five tables and no sessions table.
- Decision: Flask's built-in session (itsdangerous, `SECRET_KEY`),
  holding `user_id`, `csrf_token`, `issued_at`; age checked on the
  server; session replaced on login and register, cookie deleted on
  logout.
- Why: no extra table, no Redis, works across gunicorn workers.
- Consequences: logout cannot revoke a stolen copy of the cookie until
  it expires; rotating `SECRET_KEY` logs everyone out. Accepted for
  this app; a sessions table is the upgrade path if needed.
