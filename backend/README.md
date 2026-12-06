# PromptGram API

Flask + SQLAlchemy 2 + Alembic (Flask-Migrate), pydantic schemas.
Layout and rules: `../docs/architecture.md`.

## Local run

```sh
python -m venv .venv
.venv/Scripts/pip install -r requirements-dev.txt   # bin/ on Linux
cp .env.example .env    # then set real values (SECRET_KEY too)
flask --app wsgi db upgrade
flask --app wsgi run --port 8000 --reload
```

## Checks

```sh
ruff check . && ruff format --check .
TEST_DATABASE_URL=postgresql+psycopg://.../promptgram_test pytest
```

Tests refuse any database whose name does not end in `_test`.
The use-case order tests need no database:
`TEST_DATABASE_URL= pytest tests/use_cases --no-cov`.
Coverage must stay at or above 80%.

## Docker

- `docker build --target dev .`: flask with reload, test tools inside.
- `docker build --target prod --build-arg COMMIT_SHA=$(git rev-parse
  HEAD) .`: gunicorn on port 8000, non-root user.
- Migrations: `flask --app wsgi db upgrade` inside the api container.
