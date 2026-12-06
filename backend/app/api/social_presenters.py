"""Like and comment results -> response bodies."""

from typing import Any

from app.posts.schemas import AuthorOut
from app.schemas.comment import CommentOut, CommentPageOut
from app.schemas.like import LikeOut
from app.services.comment_list import CommentPage, CommentView
from app.services.likes import LikeState


def like_out(state: LikeState) -> dict[str, Any]:
    return LikeOut(liked=state.liked, like_count=state.like_count).model_dump()


def comment_out(view: CommentView) -> CommentOut:
    row = view.comment
    return CommentOut(
        id=row.id,
        post_id=row.post_id,
        author=AuthorOut(username=view.username),
        body=row.body,
        created_at=row.created_at,
    )


def comment_page_out(page: CommentPage) -> dict[str, Any]:
    items = [comment_out(view) for view in page.items]
    return CommentPageOut(
        items=items, next_cursor=page.next_cursor
    ).model_dump()
