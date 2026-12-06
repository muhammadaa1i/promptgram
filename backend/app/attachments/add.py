"""Add one attachment: type from the bytes, room on the post, then the
row and its write event in one commit."""

from sqlalchemy import func, select

from app.attachments.media_types import MediaType, sniff
from app.attachments.models import Attachment
from app.core.errors import BodyError
from app.core.extensions import db
from app.core.file_store import FileStore
from app.core.limits.write_events import enforce_event_limit, record_event
from app.posts.models import Post

UPLOADS_PER_MINUTE = 20
MAX_PER_POST = 4


def enforce_upload_limit(member_id: int) -> None:
    enforce_event_limit(member_id, "upload", UPLOADS_PER_MINUTE)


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


def _insert(store: FileStore, row: Attachment, uploader_id: int) -> None:
    db.session.add(row)
    record_event(uploader_id, "upload")
    try:
        db.session.commit()
    except Exception:
        db.session.rollback()
        store.remove([row.stored_name])
        raise


def add_attachment(
    store: FileStore, post_id: int, uploader_id: int, name: str, data: bytes
) -> Attachment:
    media = _media_type(data, name)
    _ensure_room(post_id)
    row = Attachment(
        post_id=post_id,
        kind=media.kind,
        content_type=media.content_type,
        original_name=name,
        stored_name=store.save(data),
        size_bytes=len(data),
    )
    _insert(store, row, uploader_id)
    return row
