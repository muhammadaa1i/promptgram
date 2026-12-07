import pytest
from flask import Flask

from tests.support.cleanup import clean_tables
from tests.support.files import MB
from tests.support.posts import BASE, Member, assert_error, post_body

__all__ = ["clean_tables"]


@pytest.fixture
def alice(app: Flask) -> Member:
    return Member(app.test_client(), "alice")


def test_json_body_over_1_mb_is_413(alice: Member) -> None:
    body = post_body(description="x" * MB)
    assert_error(alice.send("POST", BASE, body), 413, "payload_too_large")


def test_json_body_just_under_1_mb_reaches_validation(alice: Member) -> None:
    body = post_body(description="x" * (MB - 200))
    res = alice.send("POST", BASE, body)
    assert res.get_json()["error"]["code"] == "validation_error"
