"""Use case: the author edits a post. Found, owner, then the body."""

from collections.abc import Callable

from app.feed.views import PostView
from app.http.posts.post_view import post_view
from app.posts.lookup import load_own_post
from app.posts.schemas import PostPatch
from app.posts.service import update_post


def edit_own_post(
    post_id: int, member_id: int, read_body: Callable[[], PostPatch]
) -> PostView:
    post = load_own_post(post_id, member_id)
    update_post(post, read_body().changes())
    return post_view(post_id, member_id)
