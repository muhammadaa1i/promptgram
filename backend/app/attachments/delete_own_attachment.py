"""Use case: the post's author deletes one attachment (404, then 403)."""

from app.attachments.delete import delete_attachment
from app.attachments.lookup import load_own_attachment
from app.core.file_store import FileStore


def delete_own_attachment(
    attachment_id: int, member_id: int, store: FileStore
) -> None:
    row = load_own_attachment(attachment_id, member_id)
    delete_attachment(store, row)
