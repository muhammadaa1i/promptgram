"""Empty every table after a test (users cascade to all others)."""

from collections.abc import Iterator

import pytest
from flask import Flask
from sqlalchemy import text

from app.extensions import db


@pytest.fixture(autouse=True)
def clean_tables(app: Flask) -> Iterator[None]:
    yield
    with app.app_context():
        db.session.execute(text("TRUNCATE users RESTART IDENTITY CASCADE"))
        db.session.commit()
