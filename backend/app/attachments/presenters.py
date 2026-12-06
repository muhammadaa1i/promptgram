"""An attachment row -> its response body."""

from app.attachments.models import Attachment
from app.attachments.schemas import AttachmentOut

MEDIA_URL = "/api/v1/media/{id}"


def attachment_out(row: Attachment) -> AttachmentOut:
    return AttachmentOut(
        id=row.id,
        post_id=row.post_id,
        kind=row.kind,
        content_type=row.content_type,
        original_name=row.original_name,
        size_bytes=row.size_bytes,
        url=MEDIA_URL.format(id=row.id),
        created_at=row.created_at,
    )
