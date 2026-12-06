from datetime import UTC, datetime, timedelta

import pytest
from flask import Flask

from tests.support.factories import make_comment
from tests.support.posts import Member, assert_error, assert_field
from tests.support.social import comment, comments, new_post

MAX_ID = 2**63 - 1


def _ids(res) -> list[int]:
    return [item["id"] for item in res.get_json()["items"]]


def test_comments_are_oldest_first(alice: Member, bob: Member) -> None:
    post_id = new_post(alice)
    sent = [
        comment(m, post_id, n).get_json()
        for m, n in [(bob, "first"), (alice, "second"), (bob, "third")]
    ]
    res = comments(alice, post_id)
    assert res.status_code == 200
    body = res.get_json()
    assert body["items"] == sent
    assert body["next_cursor"] is None


@pytest.mark.usefixtures("ctx")
def test_pages_of_20_until_the_end(alice: Member) -> None:
    post_id = new_post(alice)
    start = datetime.now(UTC) - timedelta(hours=1)
    made = [
        make_comment(post_id, alice.id, start + timedelta(seconds=i))
        for i in range(45)
    ]
    seen: list[int] = []
    cursor = None
    sizes = []
    while True:
        body = comments(alice, post_id, cursor).get_json()
        sizes.append(len(body["items"]))
        seen += [item["id"] for item in body["items"]]
        cursor = body["next_cursor"]
        if cursor is None:
            break
    assert sizes == [20, 20, 5]
    assert seen == made


@pytest.mark.usefixtures("ctx")
def test_same_time_is_ordered_by_id(alice: Member) -> None:
    post_id = new_post(alice)
    moment = datetime.now(UTC) - timedelta(minutes=5)
    made = [make_comment(post_id, alice.id, moment) for _ in range(21)]
    first = comments(alice, post_id).get_json()
    rest = comments(alice, post_id, first["next_cursor"])
    assert [i["id"] for i in first["items"]] + _ids(rest) == made
    assert rest.get_json()["next_cursor"] is None


@pytest.mark.usefixtures("ctx")
def test_exactly_20_has_no_next_page(alice: Member) -> None:
    post_id = new_post(alice)
    for _ in range(20):
        make_comment(post_id, alice.id)
    assert comments(alice, post_id).get_json()["next_cursor"] is None


def test_only_this_posts_comments(alice: Member) -> None:
    mine, other = new_post(alice), new_post(alice)
    comment(alice, other)
    assert _ids(comments(alice, mine)) == []


@pytest.mark.parametrize("cursor", ["garbage!", "abc", "eyJ0IjogMX0"])
def test_bad_cursor_is_422(alice: Member, cursor: str) -> None:
    assert_field(comments(alice, new_post(alice), cursor), "cursor")


@pytest.mark.parametrize("post_id", [999999, MAX_ID + 1])
def test_unknown_post_is_404(alice: Member, post_id: int) -> None:
    assert_error(comments(alice, post_id), 404, "not_found")


def test_unknown_post_is_404_before_the_cursor(alice: Member) -> None:
    assert_error(comments(alice, 999999, "garbage!"), 404, "not_found")


def test_deleted_post_is_404(alice: Member) -> None:
    post_id = new_post(alice)
    alice.send("DELETE", f"/api/v1/posts/{post_id}")
    assert_error(comments(alice, post_id), 404, "not_found")


def test_logged_out_is_401(app: Flask, alice: Member) -> None:
    res = app.test_client().get(f"/api/v1/posts/{new_post(alice)}/comments")
    assert_error(res, 401, "unauthorized")
