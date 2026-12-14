"""GET /posts?following=1: only posts by members I follow."""

import pytest
from flask import Flask

from tests.support.factories import make_post, make_user
from tests.support.follows import follow, unfollow
from tests.support.posts import BASE, Member, assert_error

FOLLOWING = f"{BASE}?following=1"


def _ids(member: Member, path: str = FOLLOWING) -> list[int]:
    return [p["id"] for p in member.get(path).get_json()["items"]]


@pytest.mark.usefixtures("ctx")
def test_only_followed_authors(alice: Member, bob: Member) -> None:
    carol = make_user("carol")
    mine = make_post(bob.id, seconds_ago=4)
    a1 = make_post(alice.id, seconds_ago=3)
    make_post(carol, seconds_ago=2)
    a2 = make_post(alice.id, seconds_ago=1)
    follow(bob, "alice")
    assert _ids(bob) == [a2, a1]
    assert mine in _ids(bob, BASE)


def test_nothing_followed_is_an_empty_page(bob: Member) -> None:
    res = bob.get(FOLLOWING)
    assert res.status_code == 200
    assert res.get_json() == {"items": [], "next_cursor": None}


@pytest.mark.usefixtures("ctx")
def test_unfollowed_authors_drop_out(alice: Member, bob: Member) -> None:
    make_post(alice.id)
    follow(bob, "alice")
    unfollow(bob, "alice")
    assert _ids(bob) == []


@pytest.mark.usefixtures("ctx")
def test_pages_keep_the_filter(alice: Member, bob: Member) -> None:
    carol = make_user("carol")
    posts = []
    for i in range(25):
        posts.append(make_post(alice.id, seconds_ago=100 - 2 * i))
        make_post(carol, seconds_ago=99 - 2 * i)
    follow(bob, "alice")
    first = bob.get(FOLLOWING).get_json()
    assert [p["id"] for p in first["items"]] == posts[:4:-1]
    cursor = first["next_cursor"]
    rest = bob.get(f"{FOLLOWING}&cursor={cursor}").get_json()
    assert [p["id"] for p in rest["items"]] == posts[4::-1]
    assert rest["next_cursor"] is None


@pytest.mark.usefixtures("ctx")
@pytest.mark.parametrize("value", ["0", ""])
def test_following_off_is_the_whole_feed(
    alice: Member, bob: Member, value: str
) -> None:
    post = make_post(alice.id)
    assert _ids(bob, f"{BASE}?following={value}") == [post]


@pytest.mark.parametrize("value", ["2", "yes", "true"])
def test_bad_following_is_422(bob: Member, value: str) -> None:
    res = bob.get(f"{BASE}?following={value}")
    assert_error(res, 422, "validation_error")
    assert list(res.get_json()["error"]["fields"]) == ["following"]


def test_logged_out_is_401(app: Flask) -> None:
    res = app.test_client().get(FOLLOWING)
    assert_error(res, 401, "unauthorized")
