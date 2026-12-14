"""Helpers that call the follow API as a member."""

from werkzeug.test import TestResponse

from tests.support.posts import Member

USERS = "/api/v1/users"


def follow(member: Member, username: str) -> TestResponse:
    return member.send("PUT", f"{USERS}/{username}/follow")


def unfollow(member: Member, username: str) -> TestResponse:
    return member.send("DELETE", f"{USERS}/{username}/follow")


def profile(member: Member, username: str) -> dict:
    return member.get(f"{USERS}/{username}").get_json()
