"""Add, edit and delete comments (the caller checks the author)."""

from sqlalchemy import func

from app.comments.models import Comment
from app.core.extensions import db
from app.core.limits.write_events import enforce_event_limit, record_event

COMMENTS_PER_MINUTE = 30


def enforce_comment_limit(member_id: int) -> None:
    enforce_event_limit(member_id, "comment", COMMENTS_PER_MINUTE)


def add_comment(post_id: int, author_id: int, body: str) -> Comment:
    """The caller holds the post (posts.hold_post) first."""
    row = Comment(post_id=post_id, author_id=author_id, body=body)
    db.session.add(row)
    record_event(author_id, "comment")
    db.session.commit()
    return row


def update_comment(row: Comment, body: str) -> None:
    """edited_at moves, and the edit counts toward the limit, only when
    the body really changes."""
    if row.body == body:
        return
    row.body = body
    row.edited_at = func.now()
    record_event(row.author_id, "comment")
    db.session.commit()


def delete_comment(row: Comment) -> None:
    """The write event stays, so the rate limit is not refunded."""
    db.session.delete(row)
    db.session.commit()
