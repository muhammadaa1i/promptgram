"""Public member profiles; never expose the email."""

from dataclasses import dataclass

from sqlalchemy import func, select

from app.core.errors import NotFoundError
from app.core.extensions import db
from app.models.post import Post
from app.models.user import User
from app.services.users import find_by_username


@dataclass(frozen=True)
class Profile:
    user: User
    post_count: int


def get_member(username: str) -> User:
    # Postgres cannot store or compare NUL; such a name cannot exist.
    user = None if "\x00" in username else find_by_username(username)
    if user is None:
        raise NotFoundError("Member not found")
    return user


def get_profile(username: str) -> Profile:
    user = get_member(username)
    query = select(func.count()).where(Post.author_id == user.id)
    return Profile(user, db.session.scalar(query) or 0)
