"""Find one attachment, or the caller's own one."""

from app.attachments.models import Attachment
from app.core.cursor import MAX_ID
from app.core.errors import ForbiddenError, NotFoundError
from app.core.extensions import db
from app.posts.models import Post


def get_attachment(attachment_id: int) -> Attachment:
    row = None
    if attachment_id <= MAX_ID:
        row = db.session.get(Attachment, attachment_id)
    if row is None:
        raise NotFoundError("Attachment not found")
    return row


def load_own_attachment(attachment_id: int, user_id: int) -> Attachment:
    """404 when missing, then 403 when the caller is not the author."""
    row = get_attachment(attachment_id)
    post = db.session.get(Post, row.post_id)
    if post is None or post.author_id != user_id:
        raise ForbiddenError("Only the author may change this post")
    return row
