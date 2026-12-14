import pytest
from flask import Flask

from tests.support.auth import csrf
from tests.support.posts import Member, assert_error, assert_field
from tests.support.social import (
    COMMENTS,
    comment,
    comments,
    edit_comment,
    new_post,
)

MAX_ID = 2**63 - 1


@pytest.fixture
def comment_id(alice: Member) -> int:
    return comment(alice, new_post(alice), "first").get_json()["id"]


def test_author_edits_and_comment_is_marked_edited(
    alice: Member, comment_id: int
) -> None:
    res = edit_comment(alice, comment_id, "  new text  ")
    assert res.status_code == 200
    row = res.get_json()
    assert (row["id"], row["body"]) == (comment_id, "new text")
    assert row["author"] == {"id": alice.id, "username": "alice"}
    assert row["edited_at"].endswith("Z")
    assert row["edited_at"] >= row["created_at"]


def test_list_shows_the_edit(alice: Member, comment_id: int) -> None:
    post_id = edit_comment(alice, comment_id).get_json()["post_id"]
    item = comments(alice, post_id).get_json()["items"][0]
    assert (item["body"], item["edited_at"] is not None) == ("edited", True)


def test_unedited_comments_have_null_edited_at(alice: Member) -> None:
    post_id = new_post(alice)
    assert comment(alice, post_id).get_json()["edited_at"] is None
    assert comments(alice, post_id).get_json()["items"][0]["edited_at"] is None


def test_same_text_does_not_mark_edited(alice: Member, comment_id: int) -> None:
    res = edit_comment(alice, comment_id, " first ")
    assert res.status_code == 200
    assert (res.get_json()["body"], res.get_json()["edited_at"]) == (
        "first",
        None,
    )


def test_same_text_after_an_edit_keeps_edited_at(
    alice: Member, comment_id: int
) -> None:
    first = edit_comment(alice, comment_id, "v2").get_json()["edited_at"]
    again = edit_comment(alice, comment_id, "v2").get_json()["edited_at"]
    assert again == first


def test_other_member_is_403(bob: Member, comment_id: int) -> None:
    assert_error(edit_comment(bob, comment_id), 403, "forbidden")


def test_post_author_cannot_edit_others(alice: Member, bob: Member) -> None:
    other = comment(bob, new_post(alice)).get_json()["id"]
    assert_error(edit_comment(alice, other), 403, "forbidden")


@pytest.mark.parametrize("missing", [999999, MAX_ID + 1])
def test_unknown_is_404(alice: Member, missing: int) -> None:
    assert_error(edit_comment(alice, missing), 404, "not_found")


@pytest.mark.parametrize("body", ["", "   ", "x" * 1001, "a\x00b", 5, None])
def test_bad_body_is_422(alice: Member, comment_id: int, body: object) -> None:
    assert_field(edit_comment(alice, comment_id, body), "body")


def test_unknown_key_is_422(alice: Member, comment_id: int) -> None:
    res = alice.send(
        "PATCH", f"{COMMENTS}/{comment_id}", {"body": "x", "post_id": 1}
    )
    assert res.status_code == 422


def test_1000_chars_is_ok(alice: Member, comment_id: int) -> None:
    assert edit_comment(alice, comment_id, "x" * 1000).status_code == 200


def test_owner_comes_before_body(bob: Member, comment_id: int) -> None:
    assert_error(edit_comment(bob, comment_id, ""), 403, "forbidden")


def test_logged_out_is_401(app: Flask, comment_id: int) -> None:
    client = app.test_client()
    res = client.patch(
        f"{COMMENTS}/{comment_id}",
        json={"body": "x"},
        headers={"X-CSRFToken": csrf(client)},
    )
    assert_error(res, 401, "unauthorized")


def test_missing_csrf_is_403_before_404(alice: Member) -> None:
    res = alice.client.patch(f"{COMMENTS}/999999", json={"body": "x"})
    assert_error(res, 403, "csrf_failed")
