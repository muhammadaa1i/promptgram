"""Like and unlike a post. Both are idempotent; the count is computed."""

from dataclasses import dataclass

from sqlalchemy import delete, func, select
from sqlalchemy.dialects.postgresql import insert

from app.core.extensions import db
from app.likes.models import Like
from app.posts.service import hold_post


@dataclass(frozen=True)
class LikeState:
    liked: bool
    like_count: int


def _state(post_id: int, liked: bool) -> LikeState:
    query = select(func.count()).where(Like.post_id == post_id)
    return LikeState(liked, db.session.scalar(query) or 0)


def like(post_id: int, user_id: int) -> LikeState:
    hold_post(post_id)
    row = {"post_id": post_id, "user_id": user_id}
    db.session.execute(insert(Like).values(row).on_conflict_do_nothing())
    db.session.commit()
    return _state(post_id, liked=True)


def unlike(post_id: int, user_id: int) -> LikeState:
    hold_post(post_id)
    db.session.execute(
        delete(Like).where(Like.post_id == post_id, Like.user_id == user_id)
    )
    db.session.commit()
    return _state(post_id, liked=False)
