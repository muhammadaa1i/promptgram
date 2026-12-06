"""like_count, comment_count and liked_by_me match the real rows."""

from typing import Any

from tests.support.posts import BASE, Member
from tests.support.social import comment, delete_comment, like, new_post, unlike


def _in_feed(member: Member, post_id: int) -> dict[str, Any]:
    items = member.get(BASE).get_json()["items"]
    return next(item for item in items if item["id"] == post_id)


def _in_profile(member: Member, owner: str, post_id: int) -> dict[str, Any]:
    items = member.get(f"/api/v1/users/{owner}/posts").get_json()["items"]
    return next(item for item in items if item["id"] == post_id)


def _views(member: Member, post_id: int) -> list[dict[str, Any]]:
    return [
        member.get(f"{BASE}/{post_id}").get_json(),
        _in_feed(member, post_id),
        _in_profile(member, "alice", post_id),
    ]


def _state(view: dict[str, Any]) -> tuple[int, int, bool]:
    return view["like_count"], view["comment_count"], view["liked_by_me"]


def test_counts_follow_likes_and_comments(alice: Member, bob: Member) -> None:
    post_id = new_post(alice)
    like(alice, post_id)
    like(bob, post_id)
    ids = [comment(bob, post_id).get_json()["id"] for _ in range(3)]
    assert {_state(v) for v in _views(bob, post_id)} == {(2, 3, True)}
    unlike(bob, post_id)
    delete_comment(bob, ids[0])
    assert {_state(v) for v in _views(bob, post_id)} == {(1, 2, False)}
    assert {_state(v) for v in _views(alice, post_id)} == {(1, 2, True)}


def test_counts_are_per_post(alice: Member, bob: Member) -> None:
    liked, other = new_post(alice), new_post(alice)
    like(bob, liked)
    comment(bob, liked)
    assert {_state(v) for v in _views(bob, other)} == {(0, 0, False)}
