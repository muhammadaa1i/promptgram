"""One post as the reader sees it: counts from the real like/comment
rows, liked and bookmarked by me, attachments."""

from dataclasses import dataclass, replace

from sqlalchemy import Select, exists, func, select

from app.attachments.models import Attachment
from app.attachments.queries import attachments_by_post
from app.auth.models import User
from app.bookmarks.models import Bookmark
from app.comments.models import Comment
from app.core.extensions import db
from app.likes.models import Like
from app.posts.models import Post


@dataclass(frozen=True)
class PostView:
    post: Post
    username: str
    like_count: int
    comment_count: int
    liked_by_me: bool
    bookmarked_by_me: bool
    attachments: tuple[Attachment, ...] = ()


def _count(model: type[Like] | type[Comment]) -> object:
    query = select(func.count()).where(model.post_id == Post.id)
    return query.scalar_subquery()


def views_query(me: int) -> Select:
    liked = exists().where(Like.post_id == Post.id, Like.user_id == me)
    saved = exists().where(Bookmark.post_id == Post.id, Bookmark.user_id == me)
    return select(
        Post, User.username, _count(Like), _count(Comment), liked, saved
    ).join(User, User.id == Post.author_id)


def to_view(row: tuple) -> PostView:
    return PostView(*row)


def with_attachments(views: list[PostView]) -> list[PostView]:
    found = attachments_by_post([view.post.id for view in views])
    return [
        replace(view, attachments=tuple(found.get(view.post.id, ())))
        for view in views
    ]


def get_post_view(post_id: int, me: int) -> PostView | None:
    row = db.session.execute(views_query(me).where(Post.id == post_id)).first()
    if row is None:
        return None
    return with_attachments([to_view(tuple(row))])[0]
