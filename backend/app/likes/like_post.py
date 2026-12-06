"""Use case: a member likes a post. Found, then the write."""

from app.likes.queries import LikeState, like_state
from app.likes.service import add_like
from app.posts.service import hold_post


def like_post(post_id: int, member_id: int) -> LikeState:
    hold_post(post_id)
    add_like(post_id, member_id)
    return like_state(post_id, liked=True)
