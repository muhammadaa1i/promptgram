"""The caller's bookmarked posts, newest saved first, keyset pages of
20 (the cursor holds the bookmark time and the post id)."""

from sqlalchemy import Select, tuple_
from sqlalchemy.orm import aliased

from app.bookmarks.models import Bookmark
from app.core.cursor import Cursor, encode_cursor
from app.core.extensions import db
from app.feed.pages import PAGE_SIZE, FeedPage
from app.feed.views import to_view, views_query, with_attachments
from app.posts.models import Post


def _query(me: int, cursor: Cursor | None) -> Select:
    # Aliased, so the bookmarked_by_me EXISTS on bookmarks does not
    # correlate to this join.
    mine = aliased(Bookmark)
    query = views_query(me).add_columns(mine.created_at)
    query = query.join(mine, (mine.post_id == Post.id) & (mine.user_id == me))
    if cursor is not None:
        key = tuple_(mine.created_at, mine.post_id)
        query = query.where(key < tuple_(cursor.created_at, cursor.id))
    return query.order_by(mine.created_at.desc(), mine.post_id.desc())


def saved_posts(me: int, cursor: Cursor | None) -> FeedPage:
    """One page plus one row to know if more exist."""
    rows = db.session.execute(_query(me, cursor).limit(PAGE_SIZE + 1)).all()
    views = with_attachments([to_view(tuple(row)[:-1]) for row in rows])
    if len(rows) <= PAGE_SIZE:
        return FeedPage(views, None)
    last = rows[PAGE_SIZE - 1]
    cursor_out = Cursor(last[-1], views[PAGE_SIZE - 1].post.id)
    return FeedPage(views[:PAGE_SIZE], encode_cursor(cursor_out))
