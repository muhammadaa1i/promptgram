import pytest
from flask import Flask

from tests.support.factories import make_post
from tests.support.posts import Member, assert_error

USERS = "/api/v1/users"


@pytest.mark.usefixtures("ctx")
@pytest.mark.parametrize("name", ["alice", "ALICE", "Alice"])
def test_profile_in_any_case(alice: Member, bob: Member, name: str) -> None:
    for _ in range(3):
        make_post(alice.id)
    make_post(bob.id)
    res = bob.get(f"{USERS}/{name}")
    assert res.status_code == 200
    body = res.get_json()
    assert set(body) == {"username", "created_at", "post_count"}
    assert (body["username"], body["post_count"]) == ("alice", 3)
    assert body["created_at"].endswith("Z")


def test_profile_without_posts_counts_zero(alice: Member) -> None:
    assert alice.get(f"{USERS}/alice").get_json()["post_count"] == 0


@pytest.mark.parametrize(
    "path", ["nobody", "nobody/posts", "%00", "%00/posts", "ali%00ce"]
)
def test_unknown_username_is_404(alice: Member, path: str) -> None:
    assert_error(alice.get(f"{USERS}/{path}"), 404, "not_found")


@pytest.mark.usefixtures("ctx")
def test_profile_posts_are_only_that_members(
    alice: Member, bob: Member
) -> None:
    mine = [make_post(alice.id, seconds_ago=100 - i) for i in range(21)]
    make_post(bob.id)
    first = bob.get(f"{USERS}/ALICE/posts").get_json()
    assert [p["id"] for p in first["items"]] == mine[:0:-1]
    assert {p["author"]["username"] for p in first["items"]} == {"alice"}
    cursor = first["next_cursor"]
    rest = bob.get(f"{USERS}/alice/posts?cursor={cursor}").get_json()
    assert [p["id"] for p in rest["items"]] == [mine[0]]
    assert rest["next_cursor"] is None


def test_bad_cursor_on_profile_is_422(alice: Member) -> None:
    res = alice.get(f"{USERS}/alice/posts?cursor=!!")
    assert res.status_code == 422
    assert list(res.get_json()["error"]["fields"]) == ["cursor"]


def test_unknown_member_is_404_before_the_cursor(alice: Member) -> None:
    res = alice.get(f"{USERS}/nobody/posts?cursor=!!")
    assert_error(res, 404, "not_found")


def test_email_is_never_shown(alice: Member) -> None:
    alice.create()
    for path in ("alice", "alice/posts"):
        assert "@x.io" not in alice.get(f"{USERS}/{path}").get_data(True)


@pytest.mark.parametrize("path", ["alice", "alice/posts"])
def test_logged_out_is_401(app: Flask, alice: Member, path: str) -> None:
    res = app.test_client().get(f"{USERS}/{path}")
    assert_error(res, 401, "unauthorized")
