import base64
import json
from datetime import UTC, datetime

import pytest
from flask import Flask

from tests.support.factories import (
    make_comment,
    make_like,
    make_post,
    make_user,
)
from tests.support.posts import BASE, Member, assert_error, assert_field


def _pages(member: Member, path: str = BASE) -> list[list[int]]:
    pages, cursor = [], None
    while True:
        url = path if cursor is None else f"{path}?cursor={cursor}"
        body = member.get(url).get_json()
        pages.append([item["id"] for item in body["items"]])
        cursor = body["next_cursor"]
        if cursor is None:
            return pages


def test_empty_feed_is_an_empty_page(alice: Member) -> None:
    res = alice.get(BASE)
    assert res.status_code == 200
    assert res.get_json() == {"items": [], "next_cursor": None}


@pytest.mark.usefixtures("ctx")
@pytest.mark.parametrize(
    ("count", "sizes"),
    [(1, [1]), (20, [20]), (21, [20, 1]), (41, [20, 20, 1])],
)
def test_pages_hold_20_newest_first(
    alice: Member, count: int, sizes: list[int]
) -> None:
    ids = [make_post(alice.id, seconds_ago=1000 - i) for i in range(count)]
    pages = _pages(alice)
    assert [len(page) for page in pages] == sizes
    assert [i for page in pages for i in page] == ids[::-1]


@pytest.mark.usefixtures("ctx")
def test_posts_with_the_same_time_page_exactly_once(alice: Member) -> None:
    same = datetime(2026, 12, 1, 10, 0, 0, 123456, tzinfo=UTC)
    ids = [make_post(alice.id, at=same) for _ in range(25)]
    pages = _pages(alice)
    assert [len(page) for page in pages] == [20, 5]
    assert [i for page in pages for i in page] == sorted(ids, reverse=True)


@pytest.mark.usefixtures("ctx")
def test_microseconds_apart_are_not_skipped(alice: Member) -> None:
    base = datetime(2026, 12, 1, 10, 0, 0, tzinfo=UTC)
    ids = [
        make_post(alice.id, at=base.replace(microsecond=i)) for i in range(21)
    ]
    pages = _pages(alice)
    assert [i for page in pages for i in page] == ids[::-1]


@pytest.mark.usefixtures("ctx")
def test_counts_come_from_real_rows(alice: Member, bob: Member) -> None:
    post_id = make_post(alice.id)
    other_id = make_post(alice.id, seconds_ago=5)
    for name in ("liker1", "liker2"):
        make_like(post_id, make_user(name))
    make_like(post_id, bob.id)
    for _ in range(4):
        make_comment(post_id, bob.id)
    make_like(other_id, alice.id)
    by_bob = bob.get(BASE).get_json()["items"]
    assert [p["like_count"] for p in by_bob] == [3, 1]
    assert [p["comment_count"] for p in by_bob] == [4, 0]
    assert [p["liked_by_me"] for p in by_bob] == [True, False]
    by_alice = alice.get(BASE).get_json()["items"]
    assert [p["liked_by_me"] for p in by_alice] == [False, True]
    one = bob.get(f"{BASE}/{post_id}").get_json()
    assert (one["like_count"], one["comment_count"]) == (3, 4)
    assert one["liked_by_me"] is True


def _encode(value: object) -> str:
    raw = json.dumps(value).encode()
    return base64.urlsafe_b64encode(raw).decode().rstrip("=")


T = "2026-12-01T10:00:00.000001+00:00"


@pytest.mark.parametrize(
    "cursor",
    [
        "!!!",
        "",
        "a",
        base64.urlsafe_b64encode(b"not json").decode(),
        _encode([T, 1]),
        _encode({"t": T}),
        _encode({"id": 1}),
        _encode({"t": T, "id": 1, "x": 2}),
        _encode({"t": T, "id": "1"}),
        _encode({"t": T, "id": 0}),
        _encode({"t": T, "id": True}),
        _encode({"t": T, "id": 2**63}),
        _encode({"t": "yesterday", "id": 1}),
        _encode({"t": 5, "id": 1}),
        _encode({"t": "2026-12-01T10:00:00", "id": 1}),
    ],
)
def test_bad_cursor_is_422(alice: Member, cursor: str) -> None:
    assert_field(alice.get(f"{BASE}?cursor={cursor}"), "cursor")


def test_logged_out_feed_is_401(app: Flask) -> None:
    assert_error(app.test_client().get(BASE), 401, "unauthorized")
