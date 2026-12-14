"""Response bodies of a post and a page of posts."""

from pydantic import BaseModel

from app.attachments.schemas import AttachmentOut
from app.auth.schemas import AuthorOut
from app.core.schemas.time import UtcTime


class PostOut(BaseModel):
    id: int
    author: AuthorOut
    title: str
    prompt: str
    description: str | None
    model: str | None
    edited: bool
    created_at: UtcTime
    updated_at: UtcTime
    like_count: int
    comment_count: int
    liked_by_me: bool
    bookmarked_by_me: bool
    attachments: list[AttachmentOut]


class PostPage(BaseModel):
    items: list[PostOut]
    next_cursor: str | None
