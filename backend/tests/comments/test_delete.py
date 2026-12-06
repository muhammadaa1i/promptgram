import pytest
from flask import Flask
from sqlalchemy import func, select

from app.comments.models import Comment
from app.core.extensions import db
from app.likes.models import Like
from tests.support.auth import csrf
from tests.support.posts import BASE, Member, assert_error
from tests.support.social import (
    COMMENTS,
    comment,
    comments,
    delete_comment,
    like,
    new_post,
)

MAX_ID = 2**63 - 1


def _count(app: Flask, model: type[Comment] | type[Like]) -> int:
    with app.app_context():
        return db.session.scalar(select(func.count()).select_from(model)) or 0


def test_author_deletes_own_comment(
    app: Flask, alice: Member, bob: Member
) -> None:
    post_id = new_post(alice)
    gone = comment(bob, post_id).get_json()["id"]
    kept = comment(bob, post_id).get_json()["id"]
    res = delete_comment(bob, gone)
    assert res.status_code == 204
    assert res.data == b""
    ids = [i["id"] for i in comments(bob, post_id).get_json()["items"]]
    assert ids == [kept]
    assert _count(app, Comment) == 1


def test_other_member_is_403(alice: Member, bob: Member) -> None:
    comment_id = comment(alice, new_post(alice)).get_json()["id"]
    assert_error(delete_comment(bob, comment_id), 403, "forbidden")


def test_post_author_cannot_delete_others(alice: Member, bob: Member) -> None:
    comment_id = comment(bob, new_post(alice)).get_json()["id"]
    assert_error(delete_comment(alice, comment_id), 403, "forbidden")


@pytest.mark.parametrize("comment_id", [999999, MAX_ID + 1])
def test_unknown_is_404(alice: Member, comment_id: int) -> None:
    assert_error(delete_comment(alice, comment_id), 404, "not_found")


def test_deleting_twice_is_404(alice: Member) -> None:
    comment_id = comment(alice, new_post(alice)).get_json()["id"]
    delete_comment(alice, comment_id)
    assert_error(delete_comment(alice, comment_id), 404, "not_found")


def test_logged_out_is_401(app: Flask, alice: Member) -> None:
    comment_id = comment(alice, new_post(alice)).get_json()["id"]
    client = app.test_client()
    res = client.delete(
        f"{COMMENTS}/{comment_id}", headers={"X-CSRF-Token": csrf(client)}
    )
    assert_error(res, 401, "unauthorized")


def test_missing_csrf_is_403_before_404(alice: Member) -> None:
    res = alice.client.delete(f"{COMMENTS}/999999")
    assert_error(res, 403, "csrf_failed")


def test_deleting_a_post_removes_likes_and_comments(
    app: Flask, alice: Member, bob: Member
) -> None:
    post_id, kept = new_post(alice), new_post(alice)
    for member in (alice, bob):
        like(member, post_id)
        comment(member, post_id)
    like(bob, kept)
    comment(bob, kept)
    assert alice.send("DELETE", f"{BASE}/{post_id}").status_code == 204
    assert _count(app, Like) == 1
    assert _count(app, Comment) == 1
