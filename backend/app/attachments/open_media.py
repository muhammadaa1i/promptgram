"""Use case: find an attachment's file to send; 404 when the row or the
file on disk is missing."""

from dataclasses import dataclass
from pathlib import Path

from app.attachments.lookup import get_attachment
from app.attachments.models import Attachment
from app.core.errors import NotFoundError
from app.core.file_store import FileStore


@dataclass(frozen=True)
class MediaFile:
    row: Attachment
    path: Path


def open_media(attachment_id: int, store: FileStore) -> MediaFile:
    row = get_attachment(attachment_id)
    path = store.path(row.stored_name)
    if not path.is_file():
        raise NotFoundError("Attachment not found")
    return MediaFile(row, path)
