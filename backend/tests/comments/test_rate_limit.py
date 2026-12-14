import pytest
from flask import Flask
from sqlalchemy import func, select

from app.core.extensions import db
from app.core.limits.write_event import WriteEvent
from tests.support.factories import count_events, make_event, make_user
from tests.support.posts import Member, assert_error, assert_field
from tests.support.social import (
    comment,
    delete_comment,
    edit_comment,
    new_post,
)

KIND = "comment"


def _fill(member_id: int, seconds_ago: int, count: int = 30) -> None:
    for _ in range(count):
        make_event(member_id, KIND, seconds_ago=seconds_ago)


@pytest.mark.usefixtures("ctx")
def test_31st_comment_in_a_minute_is_429(alice: Member) -> None:
    _fill(alice.id, seconds_ago=58)
    res = comment(alice, new_post(alice))
    assert_error(res, 429, "rate_limited")
    assert 1 <= int(res.headers["Retry-After"]) <= 3


def test_30_real_comments_then_the_31st_is_429(alice: Member) -> None:
    post_id = new_post(alice)
    for _ in range(30):
        assert comment(alice, post_id).status_code == 201
    assert_error(comment(alice, post_id), 429, "rate_limited")


def test_deleting_comments_does_not_refund(alice: Member) -> None:
    post_id = new_post(alice)
    ids = [comment(alice, post_id).get_json()["id"] for _ in range(30)]
    for comment_id in ids:
        assert delete_comment(alice, comment_id).status_code == 204
    assert_error(comment(alice, post_id), 429, "rate_limited")


@pytest.mark.usefixtures("ctx")
def test_events_older_than_a_minute_do_not_count(alice: Member) -> None:
    _fill(alice.id, seconds_ago=61)
    assert comment(alice, new_post(alice)).status_code == 201


@pytest.mark.usefixtures("ctx")
def test_other_kinds_do_not_count(alice: Member) -> None:
    post_id = new_post(alice)
    for kind in ("post", "upload"):
        for _ in range(30):
            make_event(alice.id, kind, seconds_ago=1)
    assert comment(alice, post_id).status_code == 201


@pytest.mark.usefixtures("ctx")
def test_other_members_do_not_count(alice: Member) -> None:
    _fill(make_user("carol"), seconds_ago=1)
    assert comment(alice, new_post(alice)).status_code == 201


@pytest.mark.usefixtures("ctx")
def test_limit_comes_before_404_and_body(alice: Member) -> None:
    _fill(alice.id, seconds_ago=1)
    assert_error(comment(alice, 999999, ""), 429, "rate_limited")


@pytest.mark.usefixtures("ctx")
def test_old_events_are_pruned_on_write(app: Flask, alice: Member) -> None:
    carol = make_user("carol")
    _fill(alice.id, seconds_ago=120, count=3)
    _fill(carol, seconds_ago=120, count=2)
    make_event(alice.id, "post", seconds_ago=120)
    comment(alice, new_post(alice))
    rows = db.session.execute(
        select(WriteEvent.user_id, WriteEvent.kind, func.count())
        .group_by(WriteEvent.user_id, WriteEvent.kind)
        .order_by(WriteEvent.user_id, WriteEvent.kind)
    ).all()
    assert [tuple(r) for r in rows] == [
        (alice.id, "comment", 1),
        (alice.id, "post", 1),
        (carol, "comment", 2),
    ]


@pytest.mark.usefixtures("ctx")
def test_rejected_comments_record_no_event(alice: Member) -> None:
    assert_field(comment(alice, new_post(alice), ""), "body")
    assert_error(comment(alice, 999999), 404, "not_found")
    assert count_events(alice.id, KIND) == 0


@pytest.mark.usefixtures("ctx")
def test_a_429_records_no_event(alice: Member) -> None:
    _fill(alice.id, seconds_ago=58)
    post_id = new_post(alice)
    for _ in range(3):
        assert_error(comment(alice, post_id), 429, "rate_limited")
    assert count_events(alice.id, KIND) == 30


@pytest.mark.usefixtures("ctx")
def test_edit_is_429_when_the_limit_is_full(alice: Member) -> None:
    comment_id = comment(alice, new_post(alice)).get_json()["id"]
    _fill(alice.id, seconds_ago=1, count=29)
    assert_error(edit_comment(alice, comment_id), 429, "rate_limited")


@pytest.mark.usefixtures("ctx")
def test_edit_limit_comes_before_404_and_body(alice: Member) -> None:
    _fill(alice.id, seconds_ago=1)
    assert_error(edit_comment(alice, 999999, ""), 429, "rate_limited")


@pytest.mark.usefixtures("ctx")
def test_only_a_real_edit_records_an_event(alice: Member) -> None:
    comment_id = comment(alice, new_post(alice), "same").get_json()["id"]
    assert edit_comment(alice, comment_id, "same").status_code == 200
    assert count_events(alice.id, KIND) == 1
    assert edit_comment(alice, comment_id, "new").status_code == 200
    assert count_events(alice.id, KIND) == 2
