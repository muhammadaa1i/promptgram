"""Shared fixtures. The db guard runs before any connection is made."""

import os
import shutil
from collections.abc import Iterator
from pathlib import Path

import pytest
from flask import Flask
from flask.testing import FlaskClient
from flask_migrate import upgrade

from app import create_app
from app.core.extensions import db
from app.core.settings import Settings
from tests.support.db_guard import (
    require_test_database,
    require_test_name,
)

TEST_SECRET = "test-secret-key-that-is-long-enough-32"
TEST_COMMIT = "abc1234"
# Inside the project (gitignored .tmp/), removed after the session.
UPLOADS = Path(__file__).resolve().parent.parent / ".tmp" / "test-uploads"


def make_settings(
    database_url: str,
    cookie_secure: bool = False,
    upload_dir: str = "",
    proxy_hops: int = 0,
    register_limit: int = 5,
) -> Settings:
    return Settings(
        database_url=database_url,
        secret_key=TEST_SECRET,
        commit_sha=TEST_COMMIT,
        cookie_secure=cookie_secure,
        upload_dir=upload_dir or str(UPLOADS),
        proxy_hops=proxy_hops,
        register_limit=register_limit,
    )


@pytest.fixture(scope="session")
def database_url() -> str:
    url = os.environ.get("TEST_DATABASE_URL", "")
    if not url:
        pytest.exit("TEST_DATABASE_URL is not set", returncode=2)
    return require_test_database(url)


@pytest.fixture(scope="session")
def app(database_url: str) -> Iterator[Flask]:
    app = create_app(make_settings(database_url))
    with app.app_context():
        connected = db.session.execute(db.text("SELECT current_database()"))
        require_test_name(connected.scalar_one())
        db.session.remove()
        upgrade()
    UPLOADS.mkdir(parents=True, exist_ok=True)
    yield app
    shutil.rmtree(UPLOADS, ignore_errors=True)


@pytest.fixture
def client(app: Flask) -> FlaskClient:
    return app.test_client()
