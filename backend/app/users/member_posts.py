"""Use case: a member reads another member's posts. Found, then page."""

from app.core.cursor import Cursor
from app.feed.queries import FeedPage, list_posts
from app.users.service import get_member


def member_posts(
    username: str, viewer_id: int, cursor: Cursor | None
) -> FeedPage:
    member = get_member(username)
    return list_posts(viewer_id, cursor, author_id=member.id)
