from collections.abc import Iterator

import pytest
from flask import Flask

from tests.support.cleanup import clean_tables
from tests.support.posts import Member

__all__ = ["clean_tables"]


@pytest.fixture
def alice(app: Flask) -> Member:
    return Member(app.test_client(), "alice")


@pytest.fixture
def bob(app: Flask) -> Member:
    return Member(app.test_client(), "bob")


@pytest.fixture
def ctx(app: Flask) -> Iterator[None]:
    """An app context, so factories can write rows."""
    with app.app_context():
        yield
