"""Use case: the author deletes a post; its attachment files go once the
delete committed."""

from app.attachments.queries import stored_names_of
from app.core.file_store import FileStore
from app.posts.lookup import load_own_post
from app.posts.service import delete_post


def delete_own_post(post_id: int, member_id: int, store: FileStore) -> None:
    post = load_own_post(post_id, member_id)
    stored_names = stored_names_of(post.id)
    delete_post(post)
    store.remove(stored_names)
