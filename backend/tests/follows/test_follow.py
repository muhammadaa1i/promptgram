import pytest
from flask import Flask
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError

from app.auth.models import User
from app.core.extensions import db
from app.follows.models import Follow
from tests.support.auth import csrf
from tests.support.factories import make_user
from tests.support.follows import USERS, follow, profile, unfollow
from tests.support.posts import Member, assert_error


def _rows(app: Flask) -> int:
    with app.app_context():
        query = select(func.count()).select_from(Follow)
        return db.session.scalar(query) or 0


def test_follow_returns_state_and_count(
    app: Flask, alice: Member, bob: Member
) -> None:
    res = follow(bob, "alice")
    assert res.status_code == 200
    assert res.get_json() == {"following": True, "follower_count": 1}
    assert _rows(app) == 1


def test_follow_twice_changes_nothing(
    app: Flask, alice: Member, bob: Member
) -> None:
    follow(bob, "alice")
    res = follow(bob, "ALICE")
    assert res.get_json() == {"following": True, "follower_count": 1}
    assert _rows(app) == 1


def test_unfollow_and_unfollow_again(
    app: Flask, alice: Member, bob: Member
) -> None:
    follow(bob, "alice")
    for _ in range(2):
        res = unfollow(bob, "alice")
        assert res.status_code == 200
        assert res.get_json() == {"following": False, "follower_count": 0}
    assert _rows(app) == 0


def test_count_is_all_followers(app: Flask, alice: Member, bob: Member) -> None:
    with app.app_context():
        make_user("carol")
    follow(bob, "carol")
    assert follow(alice, "carol").get_json()["follower_count"] == 2


@pytest.mark.parametrize("name", ["alice", "ALICE"])
def test_self_is_422(alice: Member, name: str) -> None:
    for send in (follow, unfollow):
        res = send(alice, name)
        assert_error(res, 422, "validation_error")
        assert list(res.get_json()["error"]["fields"]) == ["username"]


@pytest.mark.parametrize("name", ["nobody", "%00", "ali%00ce"])
def test_unknown_is_404(alice: Member, name: str) -> None:
    for send in (follow, unfollow):
        assert_error(send(alice, name), 404, "not_found")


@pytest.mark.parametrize("method", ["PUT", "DELETE"])
def test_logged_out_is_401(app: Flask, alice: Member, method: str) -> None:
    client = app.test_client()
    res = client.open(
        f"{USERS}/alice/follow",
        method=method,
        headers={"X-CSRFToken": csrf(client)},
    )
    assert_error(res, 401, "unauthorized")


@pytest.mark.parametrize("method", ["PUT", "DELETE"])
def test_missing_csrf_is_403_before_404(alice: Member, method: str) -> None:
    res = alice.client.open(f"{USERS}/nobody/follow", method=method)
    assert_error(res, 403, "csrf_failed")


def test_profile_counts_and_followed_by_me(
    app: Flask, alice: Member, bob: Member
) -> None:
    with app.app_context():
        make_user("carol")
    follow(bob, "alice")
    follow(bob, "carol")
    follow(alice, "carol")
    seen = profile(bob, "carol")
    assert set(seen) == {
        "username",
        "created_at",
        "post_count",
        "follower_count",
        "following_count",
        "followed_by_me",
    }
    assert (seen["follower_count"], seen["following_count"]) == (2, 0)
    assert seen["followed_by_me"] is True
    mine = profile(bob, "bob")
    assert (mine["follower_count"], mine["following_count"]) == (0, 2)
    assert mine["followed_by_me"] is False
    assert profile(alice, "alice")["followed_by_me"] is False
    unfollow(bob, "carol")
    assert profile(bob, "carol")["followed_by_me"] is False
    assert profile(bob, "carol")["follower_count"] == 1


def test_deleting_a_user_removes_their_follows(
    app: Flask, alice: Member, bob: Member
) -> None:
    follow(bob, "alice")
    follow(alice, "bob")
    with app.app_context():
        db.session.delete(db.session.get_one(User, bob.id))
        db.session.commit()
    assert _rows(app) == 0


@pytest.mark.usefixtures("ctx")
def test_database_rejects_a_self_follow(alice: Member) -> None:
    db.session.add(Follow(follower_id=alice.id, followee_id=alice.id))
    with pytest.raises(IntegrityError):
        db.session.commit()
    db.session.rollback()
