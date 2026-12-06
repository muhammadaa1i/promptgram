import pytest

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


def test_the_session_database_is_a_test_database(database_url: str) -> None:
    assert database_url.rsplit("/", 1)[-1].endswith("_test")
