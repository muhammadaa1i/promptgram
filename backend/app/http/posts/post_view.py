"""One post as the feed shows it, or 404."""

from app.core.errors import NotFoundError
from app.feed.queries import PostView, get_post_view


def post_view(post_id: int, member_id: int) -> PostView:
    view = get_post_view(post_id, member_id)
    if view is None:
        raise NotFoundError("Post not found")
    return view
