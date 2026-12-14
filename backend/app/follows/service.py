"""Add and remove a follow. Both are idempotent; the caller checks the
member exists and is not the follower."""

from sqlalchemy import delete
from sqlalchemy.dialects.postgresql import insert

from app.core.extensions import db
from app.follows.models import Follow


def add_follow(follower_id: int, followee_id: int) -> None:
    row = {"follower_id": follower_id, "followee_id": followee_id}
    db.session.execute(insert(Follow).values(row).on_conflict_do_nothing())
    db.session.commit()


def remove_follow(follower_id: int, followee_id: int) -> None:
    db.session.execute(
        delete(Follow).where(
            Follow.follower_id == follower_id,
            Follow.followee_id == followee_id,
        )
    )
    db.session.commit()
