"""Use case: a member reads another member's posts. Found, then the
cursor, then the page."""

from collections.abc import Callable

from app.core.cursor import Cursor
from app.feed.queries import FeedPage, list_posts
from app.users.service import get_member


def member_posts(
    username: str, viewer_id: int, read_cursor: Callable[[], Cursor | None]
) -> FeedPage:
    member = get_member(username)
    return list_posts(viewer_id, read_cursor(), author_id=member.id)
