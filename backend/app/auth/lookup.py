"""Find a user by id, username (any case) or email."""

from sqlalchemy import func, select

from app.auth.models import User
from app.core.extensions import db


def find_by_username(username: str) -> User | None:
    query = select(User).where(func.lower(User.username) == username.lower())
    return db.session.scalars(query).first()


def find_by_email(email: str) -> User | None:
    query = select(User).where(User.email == email.strip().lower())
    return db.session.scalars(query).first()


def get_user(user_id: int) -> User | None:
    return db.session.get(User, user_id)
