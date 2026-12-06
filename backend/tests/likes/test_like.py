import pytest
from flask import Flask
from sqlalchemy import func, select

from app.core.extensions import db
from app.likes.models import Like
from tests.support.auth import csrf
from tests.support.posts import BASE, Member, assert_error
from tests.support.social import like, new_post, unlike

MAX_ID = 2**63 - 1


def _rows(app: Flask, post_id: int) -> int:
    with app.app_context():
        query = select(func.count()).where(Like.post_id == post_id)
        return db.session.scalar(query) or 0


def test_like_answers_the_new_state(alice: Member, bob: Member) -> None:
    res = like(bob, new_post(alice))
    assert res.status_code == 200
    assert res.get_json() == {"liked": True, "like_count": 1}


def test_liking_twice_keeps_one_row(
    app: Flask, alice: Member, bob: Member
) -> None:
    post_id = new_post(alice)
    like(bob, post_id)
    res = like(bob, post_id)
    assert res.status_code == 200
    assert res.get_json() == {"liked": True, "like_count": 1}
    assert _rows(app, post_id) == 1


def test_members_may_like_their_own_post(alice: Member) -> None:
    res = like(alice, new_post(alice))
    assert res.get_json() == {"liked": True, "like_count": 1}


def test_count_includes_other_members(alice: Member, bob: Member) -> None:
    post_id = new_post(alice)
    like(alice, post_id)
    assert like(bob, post_id).get_json()["like_count"] == 2


def test_unlike_removes_the_row(app: Flask, alice: Member, bob: Member) -> None:
    post_id = new_post(alice)
    like(bob, post_id)
    like(alice, post_id)
    res = unlike(bob, post_id)
    assert res.status_code == 200
    assert res.get_json() == {"liked": False, "like_count": 1}
    assert _rows(app, post_id) == 1


def test_unlike_when_not_liked_is_200(alice: Member, bob: Member) -> None:
    post_id = new_post(alice)
    for _ in range(2):
        res = unlike(bob, post_id)
        assert res.status_code == 200
        assert res.get_json() == {"liked": False, "like_count": 0}


@pytest.mark.parametrize("send", [like, unlike])
@pytest.mark.parametrize("post_id", [999999, MAX_ID + 1])
def test_unknown_post_is_404(alice: Member, send, post_id: int) -> None:
    assert_error(send(alice, post_id), 404, "not_found")


@pytest.mark.parametrize("send", [like, unlike])
def test_deleted_post_is_404(alice: Member, bob: Member, send) -> None:
    post_id = new_post(alice)
    alice.send("DELETE", f"{BASE}/{post_id}")
    assert_error(send(bob, post_id), 404, "not_found")


@pytest.mark.parametrize("method", ["PUT", "DELETE"])
def test_logged_out_is_401(app: Flask, alice: Member, method: str) -> None:
    client = app.test_client()
    res = client.open(
        f"{BASE}/{new_post(alice)}/like",
        method=method,
        headers={"X-CSRF-Token": csrf(client)},
    )
    assert_error(res, 401, "unauthorized")


@pytest.mark.parametrize("method", ["PUT", "DELETE"])
def test_missing_csrf_is_403_before_404(alice: Member, method: str) -> None:
    res = alice.client.open(f"{BASE}/999999/like", method=method)
    assert_error(res, 403, "csrf_failed")
