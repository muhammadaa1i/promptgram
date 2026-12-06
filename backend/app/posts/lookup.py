"""Find a post: held for a like or comment, or the caller's own one."""

from sqlalchemy import select

from app.core.cursor import MAX_ID
from app.core.errors import ForbiddenError, NotFoundError
from app.core.extensions import db
from app.posts.models import Post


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
