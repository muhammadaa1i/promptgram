"""Use case: a member publishes a post. Limit first, then the body."""

from collections.abc import Callable

from app.feed.queries import PostView
from app.http.posts.post_view import post_view
from app.posts.schemas import PostCreate
from app.posts.service import create_post, enforce_post_limit


def publish_post(
    member_id: int, read_body: Callable[[], PostCreate]
) -> PostView:
    enforce_post_limit(member_id)
    body = read_body()
    post_id = create_post(member_id, body.model_dump())
    return post_view(post_id, member_id)
