"""Pages of post views, newest first, with a keyset cursor."""

from dataclasses import dataclass

from sqlalchemy import Select, tuple_

from app.core.cursor import Cursor, encode_cursor
from app.core.extensions import db
from app.feed.views import PostView, to_view, views_query, with_attachments
from app.follows.queries import followed_ids
from app.posts.models import Post

PAGE_SIZE = 20


@dataclass(frozen=True)
class FeedPage:
    items: list[PostView]
    next_cursor: str | None


def _after(query: Select, cursor: Cursor | None) -> Select:
    if cursor is None:
        return query
    key = tuple_(Post.created_at, Post.id)
    return query.where(key < tuple_(cursor.created_at, cursor.id))


def _page(views: list[PostView]) -> FeedPage:
    if len(views) <= PAGE_SIZE:
        return FeedPage(views, None)
    last = views[PAGE_SIZE - 1].post
    cursor = encode_cursor(Cursor(last.created_at, last.id))
    return FeedPage(views[:PAGE_SIZE], cursor)


def list_posts(
    me: int,
    cursor: Cursor | None,
    author_id: int | None = None,
    following: bool = False,
) -> FeedPage:
    """Newest first; one page plus one row to know if more exist.
    following: only authors that `me` follows."""
    query = _after(views_query(me), cursor)
    if author_id is not None:
        query = query.where(Post.author_id == author_id)
    if following:
        query = query.where(Post.author_id.in_(followed_ids(me)))
    query = query.order_by(Post.created_at.desc(), Post.id.desc())
    rows = db.session.execute(query.limit(PAGE_SIZE + 1)).all()
    return _page(with_attachments([to_view(tuple(row)) for row in rows]))
