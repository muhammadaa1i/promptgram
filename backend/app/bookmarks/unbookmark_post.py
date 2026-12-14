"""Use case: a member removes a bookmark. Found, then the write."""

from app.bookmarks.service import remove_bookmark
from app.posts.lookup import hold_post


def unbookmark_post(post_id: int, member_id: int) -> bool:
    hold_post(post_id)
    remove_bookmark(post_id, member_id)
    return False
