"""Add and delete comments; only the comment's author may delete one."""

from app.comments.models import Comment
from app.core.cursor import MAX_ID
from app.core.errors import ForbiddenError, NotFoundError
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


def load_own_comment(comment_id: int, user_id: int) -> Comment:
    """404 when missing, then 403 when the caller is not the author."""
    row = db.session.get(Comment, comment_id) if comment_id <= MAX_ID else None
    if row is None:
        raise NotFoundError("Comment not found")
    if row.author_id != user_id:
        raise ForbiddenError("Only the author may delete this comment")
    return row


def delete_comment(row: Comment) -> None:
    """The write event stays, so the rate limit is not refunded."""
    db.session.delete(row)
    db.session.commit()
