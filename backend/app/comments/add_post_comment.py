"""Use case: a member comments on a post. Limit, found, then body."""

from collections.abc import Callable

from app.comments.listing import CommentView, comment_view
from app.comments.schemas import CommentCreate
from app.comments.service import add_comment, enforce_comment_limit
from app.posts.service import hold_post


def add_post_comment(
    post_id: int, member_id: int, read_body: Callable[[], CommentCreate]
) -> CommentView:
    enforce_comment_limit(member_id)
    hold_post(post_id)
    body = read_body()
    return comment_view(add_comment(post_id, member_id, body.body))
