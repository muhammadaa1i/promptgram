"""Use case: upload one file to a post. Guard steps 3-6 in order: limit,
post found, caller owns it, body (docs/architecture.md)."""

from collections.abc import Callable

from app.attachments.add import add_attachment
from app.attachments.limit import enforce_upload_limit
from app.attachments.models import Attachment
from app.attachments.uploads import Upload
from app.core.file_store import FileStore
from app.posts.lookup import load_own_post


def upload_attachment(
    post_id: int,
    member_id: int,
    read_upload: Callable[[], Upload],
    store: FileStore,
) -> Attachment:
    enforce_upload_limit(member_id)
    load_own_post(post_id, member_id)
    upload = read_upload()
    return add_attachment(store, post_id, member_id, upload.name, upload.data)
