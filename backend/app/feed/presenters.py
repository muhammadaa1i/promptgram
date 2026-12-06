"""Feed results -> response bodies."""

from typing import Any

from app.attachments.presenters import attachment_out
from app.auth.schemas import AuthorOut
from app.feed.pages import FeedPage
from app.feed.schemas import PostOut, PostPage
from app.feed.views import PostView


def post_out(view: PostView) -> PostOut:
    post = view.post
    return PostOut(
        id=post.id,
        author=AuthorOut(username=view.username),
        title=post.title,
        prompt=post.prompt,
        model=post.model,
        notes=post.notes,
        created_at=post.created_at,
        edited_at=post.edited_at,
        like_count=view.like_count,
        comment_count=view.comment_count,
        liked_by_me=view.liked_by_me,
        attachments=[attachment_out(row) for row in view.attachments],
    )


def page_out(page: FeedPage) -> dict[str, Any]:
    items = [post_out(view) for view in page.items]
    return PostPage(items=items, next_cursor=page.next_cursor).model_dump()
