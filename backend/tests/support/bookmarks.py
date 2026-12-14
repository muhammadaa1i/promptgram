"""Helpers that call the bookmarks API as a member."""

from werkzeug.test import TestResponse

from tests.support.posts import BASE, Member

SAVED = "/api/v1/me/bookmarks"


def bookmark(member: Member, post_id: int) -> TestResponse:
    return member.send("PUT", f"{BASE}/{post_id}/bookmark")


def unbookmark(member: Member, post_id: int) -> TestResponse:
    return member.send("DELETE", f"{BASE}/{post_id}/bookmark")


def saved(member: Member, cursor: str | None = None) -> TestResponse:
    query = "" if cursor is None else f"?cursor={cursor}"
    return member.get(f"{SAVED}{query}")


def saved_ids(member: Member) -> list[int]:
    return [p["id"] for p in saved(member).get_json()["items"]]
