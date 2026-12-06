"""Add, find and delete post attachments; files live in storage."""

from collections import defaultdict

from sqlalchemy import func, join, select

from app.extensions import db
from app.models.attachment import Attachment
from app.models.post import Post
from app.services import storage
from app.services.cursor import MAX_ID
from app.services.errors import BodyError, ForbiddenError, NotFoundError
from app.services.media_types import MediaType, sniff
from app.services.rate_limit import enforce_limit

UPLOADS_PER_MINUTE = 20
MAX_PER_POST = 4


def enforce_upload_limit(member_id: int) -> None:
    """Counts attachments on the member's posts from the last minute."""
    on_posts = join(Attachment, Post, Attachment.post_id == Post.id)
    enforce_limit(
        Post.author_id,
        Attachment.created_at,
        member_id,
        UPLOADS_PER_MINUTE,
        source=on_posts,
    )


def _media_type(data: bytes, name: str) -> MediaType:
    media = sniff(data, name)
    if media is None:
        raise BodyError("file: this file type is not allowed", field="file")
    return media


def _ensure_room(post_id: int) -> None:
    """Lock the post row, so 2 parallel uploads can't make a 5th."""
    lock = select(Post.id).where(Post.id == post_id).with_for_update()
    db.session.execute(lock)
    count = select(func.count()).where(Attachment.post_id == post_id)
    if db.session.scalar(count) >= MAX_PER_POST:
        raise BodyError(
            f"file: a post has at most {MAX_PER_POST} attachments",
            field="file",
        )


def _insert(row: Attachment) -> None:
    db.session.add(row)
    try:
        db.session.commit()
    except Exception:
        db.session.rollback()
        storage.remove([row.stored_name])
        raise


def add_attachment(post_id: int, name: str, data: bytes) -> Attachment:
    media = _media_type(data, name)
    _ensure_room(post_id)
    row = Attachment(
        post_id=post_id,
        kind=media.kind,
        content_type=media.content_type,
        original_name=name,
        stored_name=storage.save(data),
        size_bytes=len(data),
    )
    _insert(row)
    return row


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


def delete_attachment(row: Attachment) -> None:
    """The row goes first; the file follows once the commit worked."""
    stored_name = row.stored_name
    db.session.delete(row)
    db.session.commit()
    storage.remove([stored_name])


def stored_names_of(post_id: int) -> list[str]:
    query = select(Attachment.stored_name).where(Attachment.post_id == post_id)
    return list(db.session.scalars(query))


def attachments_by_post(post_ids: list[int]) -> dict[int, list[Attachment]]:
    """Each post's attachments, oldest first, in one query."""
    query = (
        select(Attachment)
        .where(Attachment.post_id.in_(post_ids))
        .order_by(Attachment.post_id, Attachment.id)
    )
    grouped: dict[int, list[Attachment]] = defaultdict(list)
    for row in db.session.scalars(query):
        grouped[row.post_id].append(row)
    return grouped
