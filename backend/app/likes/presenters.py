"""A like state -> its response body."""

from typing import Any

from app.likes.schemas import LikeOut
from app.likes.service import LikeState


def like_out(state: LikeState) -> dict[str, Any]:
    return LikeOut(liked=state.liked, like_count=state.like_count).model_dump()
