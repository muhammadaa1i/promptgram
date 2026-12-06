"""Tests may only ever touch a database whose name ends in `_test`."""

from sqlalchemy.engine import make_url

TEST_SUFFIX = "_test"


class UnsafeTestDatabaseError(RuntimeError):
    """The test database URL points at a non-test database."""


def require_test_name(name: str) -> str:
    """Return `name`, or raise when it is not a *_test db name."""
    if not name.endswith(TEST_SUFFIX):
        raise UnsafeTestDatabaseError(
            f"Refusing to run tests on database {name!r}: "
            f"its name must end in {TEST_SUFFIX!r}"
        )
    return name


def require_test_database(url: str) -> str:
    """Return `url` unchanged, or raise when its db is not a *_test db.

    Query parameters (`dbname`, `service`, `options`, ...) can make the
    driver connect to another database than the path names, so any
    query string is refused.
    """
    parsed = make_url(url)
    if parsed.query:
        raise UnsafeTestDatabaseError(
            "Refusing a test database URL with query parameters"
        )
    require_test_name(parsed.database or "")
    return url
