"""Rows made straight in the db, for setups the API can't make fast."""

from datetime import UTC, datetime, timedelta
from secrets import token_hex

from app.extensions import db
from app.models.attachment import Attachment
from app.models.comment import Comment
from app.models.like import Like
from app.models.post import Post
from app.models.user import User
from app.models.write_event import WriteEvent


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


def make_attachment(post_id: int, seconds_ago: int = 0) -> None:
    """A row only (no file on disk), for counting tests."""
    created = datetime.now(UTC) - timedelta(seconds=seconds_ago)
    row = Attachment(
        post_id=post_id,
        kind="image",
        content_type="image/png",
        original_name="a.png",
        stored_name=token_hex(16),
        size_bytes=1,
        created_at=created,
    )
    db.session.add(row)
    db.session.commit()
