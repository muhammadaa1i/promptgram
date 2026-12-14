"""Use case: a member follows a member. Found, not yourself, then the
write (idempotent)."""

from app.follows.queries import FollowState, follow_state
from app.follows.rules import ensure_not_self
from app.follows.service import add_follow
from app.users.service import get_member


def follow_member(username: str, member_id: int) -> FollowState:
    member = get_member(username)
    ensure_not_self(member.id, member_id)
    add_follow(member_id, member.id)
    return follow_state(member.id, following=True)
