"""Post reads with counts computed from the real like/comment rows."""

from dataclasses import dataclass, replace

from sqlalchemy import Select, exists, func, select, tuple_

from app.attachments.models import Attachment
from app.attachments.service import attachments_by_post
from app.auth.models import User
from app.comments.models import Comment
from app.core.cursor import Cursor, encode_cursor
from app.core.extensions import db
from app.likes.models import Like
from app.posts.models import Post

PAGE_SIZE = 20


@dataclass(frozen=True)
class PostView:
    post: Post
    username: str
    like_count: int
    comment_count: int
    liked_by_me: bool
    attachments: tuple[Attachment, ...] = ()


@dataclass(frozen=True)
class FeedPage:
    items: list[PostView]
    next_cursor: str | None


def _count(model: type[Like] | type[Comment]) -> object:
    query = select(func.count()).where(model.post_id == Post.id)
    return query.scalar_subquery()


def _views(me: int) -> Select:
    liked = exists().where(Like.post_id == Post.id, Like.user_id == me)
    return select(
        Post, User.username, _count(Like), _count(Comment), liked
    ).join(User, User.id == Post.author_id)


def _to_view(row: tuple) -> PostView:
    return PostView(*row)


def _with_attachments(views: list[PostView]) -> list[PostView]:
    found = attachments_by_post([view.post.id for view in views])
    return [
        replace(view, attachments=tuple(found.get(view.post.id, ())))
        for view in views
    ]


def get_post_view(post_id: int, me: int) -> PostView | None:
    row = db.session.execute(_views(me).where(Post.id == post_id)).first()
    if row is None:
        return None
    return _with_attachments([_to_view(tuple(row))])[0]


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
    me: int, cursor: Cursor | None, author_id: int | None = None
) -> FeedPage:
    """Newest first; one page plus one row to know if more exist."""
    query = _after(_views(me), cursor)
    if author_id is not None:
        query = query.where(Post.author_id == author_id)
    query = query.order_by(Post.created_at.desc(), Post.id.desc())
    rows = db.session.execute(query.limit(PAGE_SIZE + 1)).all()
    return _page(_with_attachments([_to_view(tuple(row)) for row in rows]))
