import pytest

from tests.support.factories import make_post, make_user
from tests.support.posts import Member, assert_error


def _fill(author_id: int, seconds_ago: int, count: int = 10) -> None:
    for _ in range(count):
        make_post(author_id, seconds_ago=seconds_ago)


@pytest.mark.usefixtures("ctx")
def test_eleventh_post_in_a_minute_is_429(alice: Member) -> None:
    _fill(alice.id, seconds_ago=58)
    res = alice.create()
    assert_error(res, 429, "rate_limited")
    assert 1 <= int(res.headers["Retry-After"]) <= 3


@pytest.mark.usefixtures("ctx")
def test_nine_recent_posts_still_allow_one_more(alice: Member) -> None:
    _fill(alice.id, seconds_ago=5, count=9)
    assert alice.create().status_code == 201
    assert_error(alice.create(), 429, "rate_limited")


@pytest.mark.usefixtures("ctx")
def test_posts_older_than_a_minute_do_not_count(alice: Member) -> None:
    _fill(alice.id, seconds_ago=61)
    assert alice.create().status_code == 201


@pytest.mark.usefixtures("ctx")
def test_other_members_posts_do_not_count(alice: Member) -> None:
    _fill(make_user("carol"), seconds_ago=1)
    assert alice.create().status_code == 201


@pytest.mark.usefixtures("ctx")
def test_limit_is_checked_before_the_body(alice: Member) -> None:
    _fill(alice.id, seconds_ago=1)
    assert_error(alice.create(title=""), 429, "rate_limited")
