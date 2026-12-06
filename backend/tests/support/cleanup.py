"""Empty every table after a test (users cascade to all others;
login_failures has no user)."""

from collections.abc import Iterator

import pytest
from flask import Flask
from sqlalchemy import text

from app.core.extensions import db


@pytest.fixture(autouse=True)
def clean_tables(app: Flask) -> Iterator[None]:
    yield
    with app.app_context():
        db.session.execute(
            text("TRUNCATE users, login_failures RESTART IDENTITY CASCADE")
        )
        db.session.commit()
