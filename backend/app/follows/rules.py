"""Nobody follows themselves."""

from app.core.errors import BodyError


def ensure_not_self(member_id: int, follower_id: int) -> None:
    if member_id == follower_id:
        raise BodyError("You cannot follow yourself.", field="username")
