"""A post's like state: liked or not, and the computed count."""

from dataclasses import dataclass

from sqlalchemy import func, select

from app.core.extensions import db
from app.likes.models import Like


@dataclass(frozen=True)
class LikeState:
    liked: bool
    like_count: int


def like_state(post_id: int, liked: bool) -> LikeState:
    query = select(func.count()).where(Like.post_id == post_id)
    return LikeState(liked, db.session.scalar(query) or 0)
