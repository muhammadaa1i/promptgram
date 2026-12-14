"""Helpers that call the likes and comments API as a member."""

from werkzeug.test import TestResponse

from tests.support.posts import BASE, Member

COMMENTS = "/api/v1/comments"


def like(member: Member, post_id: int) -> TestResponse:
    return member.send("PUT", f"{BASE}/{post_id}/like")


def unlike(member: Member, post_id: int) -> TestResponse:
    return member.send("DELETE", f"{BASE}/{post_id}/like")


def comment(member: Member, post_id: int, body: object = "hi") -> TestResponse:
    return member.send("POST", f"{BASE}/{post_id}/comments", {"body": body})


def comments(
    member: Member, post_id: int, cursor: str | None = None
) -> TestResponse:
    query = "" if cursor is None else f"?cursor={cursor}"
    return member.get(f"{BASE}/{post_id}/comments{query}")


def delete_comment(member: Member, comment_id: int) -> TestResponse:
    return member.send("DELETE", f"{COMMENTS}/{comment_id}")


def new_post(member: Member) -> int:
    return member.create().get_json()["id"]


def edit_comment(
    member: Member, comment_id: int, body: object = "edited"
) -> TestResponse:
    return member.send("PATCH", f"{COMMENTS}/{comment_id}", {"body": body})
