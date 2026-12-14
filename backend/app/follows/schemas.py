"""The answer of follow and unfollow."""

from pydantic import BaseModel


class FollowOut(BaseModel):
    following: bool
    follower_count: int
