"""Empty every table after a test (users cascade to all others;
login_failures and register_attempts have no user)."""

from collections.abc import Iterator

import pytest
from flask import Flask
from sqlalchemy import text

from app.core.extensions import db

TABLES = "users, login_failures, register_attempts"


@pytest.fixture(autouse=True)
def clean_tables(app: Flask) -> Iterator[None]:
    yield
    with app.app_context():
        db.session.execute(text(f"TRUNCATE {TABLES} RESTART IDENTITY CASCADE"))
        db.session.commit()
