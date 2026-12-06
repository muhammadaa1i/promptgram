"""Add and delete comments (the caller checks the author)."""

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


def delete_comment(row: Comment) -> None:
    """The write event stays, so the rate limit is not refunded."""
    db.session.delete(row)
    db.session.commit()
