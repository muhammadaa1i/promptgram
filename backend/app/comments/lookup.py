"""Find the caller's own comment."""

from app.comments.models import Comment
from app.core.cursor import MAX_ID
from app.core.errors import ForbiddenError, NotFoundError
from app.core.extensions import db


def load_own_comment(comment_id: int, user_id: int) -> Comment:
    """404 when missing, then 403 when the caller is not the author."""
    row = db.session.get(Comment, comment_id) if comment_id <= MAX_ID else None
    if row is None:
        raise NotFoundError("Comment not found")
    if row.author_id != user_id:
        raise ForbiddenError("Only the author may delete this comment")
    return row
