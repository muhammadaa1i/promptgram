"""Use case: read one post (404 for an id out of range or unknown)."""

from app.feed.views import PostView
from app.http.posts.post_view import post_view
from app.posts.lookup import ensure_post_id


def show_post(post_id: int, member_id: int) -> PostView:
    ensure_post_id(post_id)
    return post_view(post_id, member_id)
