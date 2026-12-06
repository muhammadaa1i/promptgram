import pytest
from flask import Flask

from app.core.extensions import db
from tests.support.db_guard import (
    UnsafeTestDatabaseError,
    require_test_database,
)

BASE = "postgresql+psycopg://user:pw@localhost:5432/"


@pytest.mark.parametrize(
    "name", ["promptgram", "postgres", "promptgram_test_old", "test", ""]
)
def test_refuses_a_database_not_ending_in_test(name: str) -> None:
    with pytest.raises(UnsafeTestDatabaseError):
        require_test_database(BASE + name)


def test_accepts_a_test_database() -> None:
    url = BASE + "promptgram_test"
    assert require_test_database(url) == url


@pytest.mark.parametrize(
    "query",
    [
        "dbname=production",
        "DBNAME=production",
        "service=prod",
        "options=-c%20search_path%3Dprod",
        "sslmode=disable",
    ],
)
def test_refuses_query_parameters(query: str) -> None:
    with pytest.raises(UnsafeTestDatabaseError, match="parameters"):
        require_test_database(BASE + "safe_test?" + query)


def test_the_session_database_is_a_test_database(database_url: str) -> None:
    assert database_url.rsplit("/", 1)[-1].endswith("_test")


def test_the_connected_database_is_a_test_database(app: Flask) -> None:
    with app.app_context():
        name = db.session.execute(db.text("SELECT current_database()"))
        assert name.scalar_one().endswith("_test")
