"""A post's comments, oldest first, in keyset pages of 20."""

from dataclasses import dataclass

from sqlalchemy import Select, select, tuple_

from app.auth.models import User
from app.comments.models import Comment
from app.core.cursor import Cursor, encode_cursor
from app.core.extensions import db

PAGE_SIZE = 20


@dataclass(frozen=True)
class CommentView:
    comment: Comment
    username: str


@dataclass(frozen=True)
class CommentPage:
    items: list[CommentView]
    next_cursor: str | None


def _after(query: Select, cursor: Cursor | None) -> Select:
    if cursor is None:
        return query
    key = tuple_(Comment.created_at, Comment.id)
    return query.where(key > tuple_(cursor.created_at, cursor.id))


def _page(views: list[CommentView]) -> CommentPage:
    if len(views) <= PAGE_SIZE:
        return CommentPage(views, None)
    last = views[PAGE_SIZE - 1].comment
    cursor = encode_cursor(Cursor(last.created_at, last.id))
    return CommentPage(views[:PAGE_SIZE], cursor)


def comment_view(comment: Comment) -> CommentView:
    return CommentView(
        comment, db.session.get_one(User, comment.author_id).username
    )


def list_comments(post_id: int, cursor: Cursor | None) -> CommentPage:
    """One page plus one row to know if more exist."""
    query = (
        select(Comment, User.username)
        .join(User, User.id == Comment.author_id)
        .where(Comment.post_id == post_id)
    )
    query = _after(query, cursor).order_by(Comment.created_at, Comment.id)
    rows = db.session.execute(query.limit(PAGE_SIZE + 1)).all()
    return _page([CommentView(*row) for row in rows])
