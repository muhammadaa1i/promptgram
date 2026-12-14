import pytest
from flask import Flask
from sqlalchemy import func, select

from app.bookmarks.models import Bookmark
from app.core.extensions import db
from tests.support.auth import csrf
from tests.support.bookmarks import bookmark, unbookmark
from tests.support.posts import BASE, Member, assert_error, assert_field
from tests.support.social import new_post

MAX_ID = 2**63 - 1


def _rows(app: Flask) -> int:
    with app.app_context():
        query = select(func.count()).select_from(Bookmark)
        return db.session.scalar(query) or 0


def test_bookmark_answers_the_new_state(
    app: Flask, alice: Member, bob: Member
) -> None:
    res = bookmark(bob, new_post(alice))
    assert res.status_code == 200
    assert res.get_json() == {"bookmarked": True}
    assert _rows(app) == 1


def test_bookmarking_twice_keeps_one_row(
    app: Flask, alice: Member, bob: Member
) -> None:
    post_id = new_post(alice)
    bookmark(bob, post_id)
    res = bookmark(bob, post_id)
    assert (res.status_code, res.get_json()) == (200, {"bookmarked": True})
    assert _rows(app) == 1


def test_own_post_is_422(app: Flask, alice: Member) -> None:
    assert_field(bookmark(alice, new_post(alice)), "post_id")
    assert _rows(app) == 0


def test_unbookmark_removes_only_mine(
    app: Flask, alice: Member, bob: Member
) -> None:
    post_id = new_post(alice)
    bobs_post = new_post(bob)
    bookmark(bob, post_id)
    bookmark(alice, bobs_post)
    res = unbookmark(bob, post_id)
    assert (res.status_code, res.get_json()) == (200, {"bookmarked": False})
    assert _rows(app) == 1


def test_unbookmark_when_not_saved_is_200(alice: Member, bob: Member) -> None:
    post_id = new_post(alice)
    for _ in range(2):
        res = unbookmark(bob, post_id)
        assert (res.status_code, res.get_json()) == (
            200,
            {"bookmarked": False},
        )


def test_unbookmark_own_post_is_200(alice: Member) -> None:
    res = unbookmark(alice, new_post(alice))
    assert (res.status_code, res.get_json()) == (200, {"bookmarked": False})


@pytest.mark.parametrize("send", [bookmark, unbookmark])
@pytest.mark.parametrize("post_id", [999999, MAX_ID + 1])
def test_unknown_post_is_404(alice: Member, send, post_id: int) -> None:
    assert_error(send(alice, post_id), 404, "not_found")


def test_deleting_the_post_removes_bookmarks(
    app: Flask, alice: Member, bob: Member
) -> None:
    post_id = new_post(alice)
    bookmark(bob, post_id)
    assert alice.send("DELETE", f"{BASE}/{post_id}").status_code == 204
    assert _rows(app) == 0
    assert_error(bookmark(bob, post_id), 404, "not_found")


@pytest.mark.parametrize("method", ["PUT", "DELETE"])
def test_logged_out_is_401(app: Flask, alice: Member, method: str) -> None:
    client = app.test_client()
    res = client.open(
        f"{BASE}/{new_post(alice)}/bookmark",
        method=method,
        headers={"X-CSRFToken": csrf(client)},
    )
    assert_error(res, 401, "unauthorized")


@pytest.mark.parametrize("method", ["PUT", "DELETE"])
def test_missing_csrf_is_403_before_404(alice: Member, method: str) -> None:
    res = alice.client.open(f"{BASE}/999999/bookmark", method=method)
    assert_error(res, 403, "csrf_failed")
