import pytest

from tests.support.factories import count_events, make_event, make_user
from tests.support.posts import BASE, Member, assert_error


def _fill(member_id: int, seconds_ago: int, count: int = 10) -> None:
    for _ in range(count):
        make_event(member_id, "post", seconds_ago=seconds_ago)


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


def test_deleting_posts_does_not_refund(alice: Member) -> None:
    ids = [alice.create().get_json()["id"] for _ in range(10)]
    for post_id in ids:
        assert alice.send("DELETE", f"{BASE}/{post_id}").status_code == 204
    assert_error(alice.create(), 429, "rate_limited")


@pytest.mark.usefixtures("ctx")
def test_posts_older_than_a_minute_do_not_count(alice: Member) -> None:
    _fill(alice.id, seconds_ago=61)
    assert alice.create().status_code == 201


@pytest.mark.usefixtures("ctx")
def test_other_kinds_do_not_count(alice: Member) -> None:
    for kind in ("comment", "upload"):
        for _ in range(10):
            make_event(alice.id, kind, seconds_ago=1)
    assert alice.create().status_code == 201


@pytest.mark.usefixtures("ctx")
def test_other_members_posts_do_not_count(alice: Member) -> None:
    _fill(make_user("carol"), seconds_ago=1)
    assert alice.create().status_code == 201


@pytest.mark.usefixtures("ctx")
def test_limit_is_checked_before_the_body(alice: Member) -> None:
    _fill(alice.id, seconds_ago=1)
    assert_error(alice.create(title=""), 429, "rate_limited")


def test_failed_post_records_no_event(alice: Member) -> None:
    for _ in range(10):
        assert_error(alice.create(title=""), 422, "validation_error")
    assert alice.create().status_code == 201


@pytest.mark.usefixtures("ctx")
def test_a_429_records_no_event(alice: Member) -> None:
    _fill(alice.id, seconds_ago=58)
    for _ in range(3):
        assert_error(alice.create(), 429, "rate_limited")
    assert count_events(alice.id, "post") == 10
