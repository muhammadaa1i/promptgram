from flask import Flask
from flask_migrate import downgrade, upgrade
from sqlalchemy import text

from app.extensions import db


def _current_revision() -> str | None:
    sql = text("SELECT version_num FROM alembic_version")
    return db.session.execute(sql).scalar_one_or_none()


def test_migrations_run_down_and_up_again(app: Flask) -> None:
    with app.app_context():
        assert _current_revision() == "0001"
        downgrade(revision="base")
        assert _current_revision() is None
        upgrade()
        assert _current_revision() == "0001"
