"""Add and remove a bookmark. Both are idempotent; the caller holds
the post (posts.hold_post) first."""

from sqlalchemy import delete
from sqlalchemy.dialects.postgresql import insert

from app.bookmarks.models import Bookmark
from app.core.extensions import db


def add_bookmark(post_id: int, user_id: int) -> None:
    row = {"post_id": post_id, "user_id": user_id}
    db.session.execute(insert(Bookmark).values(row).on_conflict_do_nothing())
    db.session.commit()


def remove_bookmark(post_id: int, user_id: int) -> None:
    db.session.execute(
        delete(Bookmark).where(
            Bookmark.post_id == post_id, Bookmark.user_id == user_id
        )
    )
    db.session.commit()
