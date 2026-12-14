"""Public member profiles; never expose the email."""

from dataclasses import dataclass

from sqlalchemy import func, select

from app.auth.lookup import find_by_username
from app.auth.models import User
from app.core.errors import NotFoundError
from app.core.extensions import db
from app.follows.queries import FollowCounts, follow_counts
from app.posts.models import Post


@dataclass(frozen=True)
class Profile:
    user: User
    post_count: int
    follows: FollowCounts


def get_member(username: str) -> User:
    # Postgres cannot store or compare NUL; such a name cannot exist.
    user = None if "\x00" in username else find_by_username(username)
    if user is None:
        raise NotFoundError("Member not found")
    return user


def get_profile(username: str, viewer_id: int) -> Profile:
    user = get_member(username)
    query = select(func.count()).where(Post.author_id == user.id)
    posts = db.session.scalar(query) or 0
    return Profile(user, posts, follow_counts(user.id, viewer_id))
