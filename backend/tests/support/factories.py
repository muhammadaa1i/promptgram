"""Rows made straight in the db, for setups the API can't make fast."""

from datetime import UTC, datetime, timedelta

from sqlalchemy import func, select

from app.auth.login_failure import LoginFailure
from app.auth.models import User
from app.auth.register_attempt import RegisterAttempt
from app.comments.models import Comment
from app.core.extensions import db
from app.core.limits.write_event import WriteEvent
from app.likes.models import Like
from app.posts.models import Post


def make_user(username: str) -> int:
    user = User(username=username, email=f"{username}@x.io", password_hash="x")
    db.session.add(user)
    db.session.commit()
    return user.id


def make_post(
    author_id: int, at: datetime | None = None, seconds_ago: int = 0
) -> int:
    created = at or datetime.now(UTC) - timedelta(seconds=seconds_ago)
    post = Post(
        author_id=author_id,
        title="t",
        prompt="p",
        model="m",
        created_at=created,
    )
    db.session.add(post)
    db.session.commit()
    return post.id


def make_like(post_id: int, user_id: int) -> None:
    db.session.add(Like(post_id=post_id, user_id=user_id))
    db.session.commit()


def make_comment(
    post_id: int, author_id: int, at: datetime | None = None
) -> int:
    row = Comment(post_id=post_id, author_id=author_id, body="c")
    if at is not None:
        row.created_at = at
    db.session.add(row)
    db.session.commit()
    return row.id


def make_event(user_id: int, kind: str, seconds_ago: int = 0) -> None:
    created = datetime.now(UTC) - timedelta(seconds=seconds_ago)
    db.session.add(WriteEvent(user_id=user_id, kind=kind, created_at=created))
    db.session.commit()


def count_events(user_id: int, kind: str) -> int:
    query = select(func.count()).where(
        WriteEvent.user_id == user_id, WriteEvent.kind == kind
    )
    return db.session.scalar(query) or 0


def make_failure(ip: str, seconds_ago: int = 0) -> None:
    created = datetime.now(UTC) - timedelta(seconds=seconds_ago)
    db.session.add(LoginFailure(ip=ip, created_at=created))
    db.session.commit()


def count_failures(ip: str) -> int:
    query = select(func.count()).where(LoginFailure.ip == ip)
    return db.session.scalar(query) or 0


def make_register_attempt(ip: str, seconds_ago: int = 0) -> None:
    created = datetime.now(UTC) - timedelta(seconds=seconds_ago)
    db.session.add(RegisterAttempt(ip=ip, created_at=created))
    db.session.commit()


def count_register_attempts(ip: str) -> int:
    query = select(func.count()).where(RegisterAttempt.ip == ip)
    return db.session.scalar(query) or 0
