"""Delete one attachment: the row first, the file once that committed."""

from app.attachments.models import Attachment
from app.core.extensions import db
from app.core.file_store import FileStore


def delete_attachment(store: FileStore, row: Attachment) -> None:
    stored_name = row.stored_name
    db.session.delete(row)
    db.session.commit()
    store.remove([stored_name])
