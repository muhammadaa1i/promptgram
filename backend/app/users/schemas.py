"""Response body of a public profile."""

from pydantic import BaseModel

from app.core.schemas.time import UtcTime


class ProfileOut(BaseModel):
    username: str
    created_at: UtcTime
    post_count: int
    follower_count: int
    following_count: int
    followed_by_me: bool
