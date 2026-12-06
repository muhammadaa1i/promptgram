"""Tests may only ever touch a database whose name ends in `_test`."""

from sqlalchemy.engine import make_url

TEST_SUFFIX = "_test"


class UnsafeTestDatabaseError(RuntimeError):
    """The test database URL points at a non-test database."""


def require_test_database(url: str) -> str:
    """Return `url` unchanged, or raise when its db is not a *_test db."""
    name = make_url(url).database or ""
    if not name.endswith(TEST_SUFFIX):
        raise UnsafeTestDatabaseError(
            f"Refusing to run tests on database {name!r}: "
            f"its name must end in {TEST_SUFFIX!r}"
        )
    return url
