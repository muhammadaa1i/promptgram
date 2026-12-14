"""Members bookmark other members' posts, never their own."""

from sqlalchemy import select

from app.core.errors import BodyError
from app.core.extensions import db
from app.posts.models import Post


def ensure_not_own(post_id: int, member_id: int) -> None:
    """422 on the caller's own post; the caller holds the post first."""
    author_id = db.session.scalar(
        select(Post.author_id).where(Post.id == post_id)
    )
    if author_id == member_id:
        raise BodyError("You cannot bookmark your own post.", field="post_id")
