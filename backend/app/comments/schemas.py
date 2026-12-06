"""Request and response bodies of comments."""

from pydantic import BaseModel

from app.core.schemas.strict import StrictBody
from app.core.schemas.text import CommentBody
from app.core.schemas.time import UtcTime
from app.posts.schemas import AuthorOut


class CommentCreate(StrictBody):
    body: CommentBody


class CommentOut(BaseModel):
    id: int
    post_id: int
    author: AuthorOut
    body: str
    created_at: UtcTime


class CommentPageOut(BaseModel):
    items: list[CommentOut]
    next_cursor: str | None
