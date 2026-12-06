"""A profile -> its response body."""

from typing import Any

from app.users.schemas import ProfileOut
from app.users.service import Profile


def profile_out(profile: Profile) -> dict[str, Any]:
    user = profile.user
    return ProfileOut(
        username=user.username,
        created_at=user.created_at,
        post_count=profile.post_count,
    ).model_dump()
