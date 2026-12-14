"""Follow state and counts, always from the real rows."""

from dataclasses import dataclass

from sqlalchemy import ColumnElement, Select, exists, func, select

from app.core.extensions import db
from app.follows.models import Follow


@dataclass(frozen=True)
class FollowState:
    following: bool
    follower_count: int


@dataclass(frozen=True)
class FollowCounts:
    follower_count: int
    following_count: int
    followed_by_me: bool


def _count(column: ColumnElement[int], member_id: int) -> int:
    query = select(func.count()).select_from(Follow).where(column == member_id)
    return db.session.scalar(query) or 0


def follow_state(followee_id: int, following: bool) -> FollowState:
    return FollowState(following, _count(Follow.followee_id, followee_id))


def follow_counts(member_id: int, viewer_id: int) -> FollowCounts:
    mine = exists().where(
        Follow.follower_id == viewer_id, Follow.followee_id == member_id
    )
    return FollowCounts(
        _count(Follow.followee_id, member_id),
        _count(Follow.follower_id, member_id),
        bool(db.session.scalar(select(mine))),
    )


def followed_ids(viewer_id: int) -> Select:
    """Ids of the members the viewer follows, for an IN filter."""
    return select(Follow.followee_id).where(Follow.follower_id == viewer_id)
