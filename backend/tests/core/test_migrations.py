from alembic.config import Config
from alembic.script import ScriptDirectory
from flask import Flask
from flask_migrate import downgrade, upgrade
from sqlalchemy import inspect, text

from app.core.extensions import db


def _current_revision() -> str | None:
    sql = text("SELECT version_num FROM alembic_version")
    return db.session.execute(sql).scalar_one_or_none()


def _head(app: Flask) -> str | None:
    config = Config()
    location = app.extensions["migrate"].directory
    config.set_main_option("script_location", location)
    return ScriptDirectory.from_config(config).get_current_head()


def _has(table: str) -> bool:
    return inspect(db.engine).has_table(table)


def test_migrations_run_down_and_up_again(app: Flask) -> None:
    with app.app_context():
        assert _current_revision() == _head(app) == "0009"
        for revision, gone in [
            ("0008", "login_failures"),
            ("0006", "write_events"),
            ("0005", "attachments"),
            ("0004", "comments"),
            ("0003", "likes"),
            ("0002", "posts"),
            ("0001", "users"),
        ]:
            downgrade(revision=revision)
            assert _current_revision() == revision
            assert not _has(gone)
        downgrade(revision="base")
        assert _current_revision() is None
        upgrade()
        assert _current_revision() == _head(app)
        assert all(
            _has(t)
            for t in (
                "users",
                "posts",
                "likes",
                "comments",
                "attachments",
                "write_events",
                "login_failures",
            )
        )


def _comment_indexes() -> set[str]:
    return {ix["name"] for ix in inspect(db.engine).get_indexes("comments")}


def test_0008_drops_the_comment_author_index(app: Flask) -> None:
    with app.app_context():
        assert _comment_indexes() == {"ix_comments_post"}
        downgrade(revision="0007")
        assert "ix_comments_author_time" in _comment_indexes()
        upgrade()
        assert _comment_indexes() == {"ix_comments_post"}
