"""Create, change and delete posts (the caller checks the author)."""

from sqlalchemy import func

from app.core.extensions import db
from app.core.limits.write_events import record_event
from app.posts.models import Post


def create_post(author_id: int, fields: dict[str, str | None]) -> int:
    post = Post(author_id=author_id, **fields)
    db.session.add(post)
    record_event(author_id, "post")
    db.session.commit()
    return post.id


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
    CASCADE)."""
    db.session.delete(post)
    db.session.commit()
