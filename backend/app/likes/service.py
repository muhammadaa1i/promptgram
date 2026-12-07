"""Add and remove a like. Both are idempotent; the caller holds the
post (posts.hold_post) first."""

from sqlalchemy import delete
from sqlalchemy.dialects.postgresql import insert

from app.core.extensions import db
from app.likes.models import Like


def add_like(post_id: int, user_id: int) -> None:
    row = {"post_id": post_id, "user_id": user_id}
    db.session.execute(insert(Like).values(row).on_conflict_do_nothing())
    db.session.commit()


def remove_like(post_id: int, user_id: int) -> None:
    db.session.execute(
        delete(Like).where(Like.post_id == post_id, Like.user_id == user_id)
    )
    db.session.commit()
