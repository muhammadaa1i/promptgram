"""A follow state -> its response body."""

from typing import Any

from app.follows.queries import FollowState
from app.follows.schemas import FollowOut


def follow_out(state: FollowState) -> dict[str, Any]:
    return FollowOut(
        following=state.following, follower_count=state.follower_count
    ).model_dump()
