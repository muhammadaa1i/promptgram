"""Use case: a member reads a post's comments. Found, then the cursor
(a bad cursor on a missing post is 404, not 422), then the page."""

from collections.abc import Callable

from app.comments.listing import CommentPage, list_comments
from app.core.cursor import Cursor
from app.posts.service import hold_post


def list_post_comments(
    post_id: int, read_cursor: Callable[[], Cursor | None]
) -> CommentPage:
    hold_post(post_id)
    return list_comments(post_id, read_cursor())
