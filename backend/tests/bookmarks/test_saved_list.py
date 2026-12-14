import pytest
from flask import Flask

from tests.support.bookmarks import bookmark, saved, saved_ids, unbookmark
from tests.support.factories import make_post
from tests.support.posts import BASE, Member, assert_error
from tests.support.social import new_post

PAGE_SIZE = 20


def test_empty_list_is_200(alice: Member) -> None:
    res = saved(alice)
    assert res.status_code == 200
    assert res.get_json() == {"items": [], "next_cursor": None}


def test_newest_saved_first_not_newest_post(alice: Member, bob: Member) -> None:
    older, newer = new_post(alice), new_post(alice)
    bookmark(bob, newer)
    bookmark(bob, older)
    assert saved_ids(bob) == [older, newer]


def test_items_have_the_post_shape(alice: Member, bob: Member) -> None:
    post_id = new_post(alice)
    bookmark(bob, post_id)
    item = saved(bob).get_json()["items"][0]
    assert item["id"] == post_id
    assert item["author"] == {"id": alice.id, "username": "alice"}
    assert item["bookmarked_by_me"] is True
    assert set(item) >= {"title", "prompt", "like_count", "attachments"}


def test_only_my_bookmarks(alice: Member, bob: Member) -> None:
    first, second = new_post(alice), new_post(bob)
    bookmark(bob, first)
    bookmark(alice, second)
    assert saved_ids(bob) == [first]
    assert saved_ids(alice) == [second]


def test_unbookmarked_posts_leave_the_list(alice: Member, bob: Member) -> None:
    post_id = new_post(alice)
    bookmark(bob, post_id)
    unbookmark(bob, post_id)
    assert saved_ids(bob) == []


@pytest.mark.usefixtures("ctx")
def test_pages_of_20_walk_every_bookmark(alice: Member, bob: Member) -> None:
    ids = [make_post(alice.id) for _ in range(PAGE_SIZE + 3)]
    for post_id in ids:
        bookmark(bob, post_id)
    first = saved(bob).get_json()
    assert len(first["items"]) == PAGE_SIZE
    second = saved(bob, first["next_cursor"]).get_json()
    assert second["next_cursor"] is None
    seen = [p["id"] for p in first["items"] + second["items"]]
    assert seen == list(reversed(ids))


def test_garbage_cursor_is_422(alice: Member) -> None:
    res = saved(alice, "not-a-cursor")
    assert_error(res, 422, "validation_error")


def test_logged_out_is_401(app: Flask) -> None:
    res = app.test_client().get("/api/v1/me/bookmarks")
    assert_error(res, 401, "unauthorized")


def test_feed_and_post_show_bookmarked_by_me(
    alice: Member, bob: Member
) -> None:
    post_id = new_post(alice)
    bookmark(bob, post_id)
    assert bob.get(f"{BASE}/{post_id}").get_json()["bookmarked_by_me"] is True
    assert (
        alice.get(f"{BASE}/{post_id}").get_json()["bookmarked_by_me"] is False
    )
    feed = bob.get(BASE).get_json()["items"]
    assert [p["bookmarked_by_me"] for p in feed] == [True]
