"""Create, change and delete posts; only the author may change one."""

from sqlalchemy import func, select

from app.attachments.queries import stored_names_of
from app.core.cursor import MAX_ID
from app.core.errors import ForbiddenError, NotFoundError
from app.core.extensions import db
from app.core.limits.write_events import enforce_event_limit, record_event
from app.core.storage import file_store
from app.posts.models import Post

POSTS_PER_MINUTE = 10


def enforce_post_limit(author_id: int) -> None:
    enforce_event_limit(author_id, "post", POSTS_PER_MINUTE)


def create_post(author_id: int, fields: dict[str, str | None]) -> int:
    post = Post(author_id=author_id, **fields)
    db.session.add(post)
    record_event(author_id, "post")
    db.session.commit()
    return post.id


def ensure_post_id(post_id: int) -> None:
    if post_id > MAX_ID:
        raise NotFoundError("Post not found")


def hold_post(post_id: int) -> None:
    """404 unless the post exists; it is key-share locked until commit,
    so it can't be deleted between this check and a like or comment."""
    ensure_post_id(post_id)
    query = select(Post.id).where(Post.id == post_id)
    if db.session.scalar(query.with_for_update(key_share=True)) is None:
        raise NotFoundError("Post not found")


def load_own_post(post_id: int, user_id: int) -> Post:
    """404 when missing, then 403 when the caller is not the author."""
    ensure_post_id(post_id)
    post = db.session.get(Post, post_id)
    if post is None:
        raise NotFoundError("Post not found")
    if post.author_id != user_id:
        raise ForbiddenError("Only the author may change this post")
    return post


def update_post(post: Post, changes: dict[str, str | None]) -> None:
    """edited_at moves only when a value really changes."""
    changed = {k: v for k, v in changes.items() if getattr(post, k) != v}
    if not changed:
        return
    for name, value in changed.items():
        setattr(post, name, value)
    post.edited_at = func.now()
    db.session.commit()


def delete_post(post: Post) -> None:
    """Likes, comments and attachment rows go with it (ON DELETE
    CASCADE); the attachment files are removed after the commit."""
    stored_names = stored_names_of(post.id)
    db.session.delete(post)
    db.session.commit()
    file_store().remove(stored_names)
