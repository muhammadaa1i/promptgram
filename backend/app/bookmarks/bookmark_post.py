"""Use case: a member bookmarks a post. Found, not own, then the
write."""

from app.bookmarks.rules import ensure_not_own
from app.bookmarks.service import add_bookmark
from app.posts.lookup import hold_post


def bookmark_post(post_id: int, member_id: int) -> bool:
    hold_post(post_id)
    ensure_not_own(post_id, member_id)
    add_bookmark(post_id, member_id)
    return True
