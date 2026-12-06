"""A like state -> its response body."""

from typing import Any

from app.likes.queries import LikeState
from app.likes.schemas import LikeOut


def like_out(state: LikeState) -> dict[str, Any]:
    return LikeOut(liked=state.liked, like_count=state.like_count).model_dump()
