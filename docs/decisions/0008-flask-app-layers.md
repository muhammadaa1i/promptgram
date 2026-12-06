# 0008 Flask app factory with api / services / models / schemas

- Status: accepted, 2026-12-06
- Context: the stack is fixed (Flask, SQLAlchemy, Alembic); the code
  must stay easy for several agents to change.
- Decision: `create_app()` factory; blueprints in `api/` (HTTP only),
  rules in `services/`, tables in `models/` (Flask-SQLAlchemy),
  schemas in `schemas/`; migrations with Flask-Migrate (Alembic), one
  change per migration.
- Why: each layer has one reason to change; services are testable
  without HTTP; the factory lets tests build an app on a `_test` db.
- Consequences: a route never queries the database directly.
