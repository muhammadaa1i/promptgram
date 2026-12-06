"""Use case: a member reads a post's comments. Found, then the page."""

from app.comments.listing import CommentPage, list_comments
from app.core.cursor import Cursor
from app.posts.service import hold_post


def list_post_comments(post_id: int, cursor: Cursor | None) -> CommentPage:
    hold_post(post_id)
    return list_comments(post_id, cursor)
