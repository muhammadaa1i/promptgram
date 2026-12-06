from alembic.config import Config
from alembic.script import ScriptDirectory
from flask import Flask
from flask_migrate import downgrade, upgrade
from sqlalchemy import inspect, text

from app.extensions import db


def _current_revision() -> str | None:
    sql = text("SELECT version_num FROM alembic_version")
    return db.session.execute(sql).scalar_one_or_none()


def _head(app: Flask) -> str | None:
    config = Config()
    location = app.extensions["migrate"].directory
    config.set_main_option("script_location", location)
    return ScriptDirectory.from_config(config).get_current_head()


def _has_users() -> bool:
    return inspect(db.engine).has_table("users")


def test_migrations_run_down_and_up_again(app: Flask) -> None:
    with app.app_context():
        assert _current_revision() == _head(app) == "0002"
        downgrade(revision="0001")
        assert _current_revision() == "0001"
        assert not _has_users()
        downgrade(revision="base")
        assert _current_revision() is None
        upgrade()
        assert _current_revision() == _head(app)
        assert _has_users()
