"""Comment results -> response bodies."""

from typing import Any

from app.auth.schemas import AuthorOut
from app.comments.listing import CommentPage, CommentView
from app.comments.schemas import CommentOut, CommentPageOut


def comment_out(view: CommentView) -> CommentOut:
    row = view.comment
    return CommentOut(
        id=row.id,
        post_id=row.post_id,
        author=AuthorOut(id=row.author_id, username=view.username),
        body=row.body,
        created_at=row.created_at,
        edited_at=row.edited_at,
    )


def comment_page_out(page: CommentPage) -> dict[str, Any]:
    items = [comment_out(view) for view in page.items]
    return CommentPageOut(
        items=items, next_cursor=page.next_cursor
    ).model_dump()
