"""Use case: a member takes a like back. Found, then the write."""

from app.likes.queries import LikeState, like_state
from app.likes.service import remove_like
from app.posts.service import hold_post


def unlike_post(post_id: int, member_id: int) -> LikeState:
    hold_post(post_id)
    remove_like(post_id, member_id)
    return like_state(post_id, liked=False)
