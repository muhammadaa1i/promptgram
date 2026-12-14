"""Use case: a member stops following a member. Found, not yourself,
then the write (idempotent)."""

from app.follows.queries import FollowState, follow_state
from app.follows.rules import ensure_not_self
from app.follows.service import remove_follow
from app.users.service import get_member


def unfollow_member(username: str, member_id: int) -> FollowState:
    member = get_member(username)
    ensure_not_self(member.id, member_id)
    remove_follow(member_id, member.id)
    return follow_state(member.id, following=False)
