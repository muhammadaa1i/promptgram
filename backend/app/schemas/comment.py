"""Request and response bodies of comments."""

from pydantic import BaseModel

from app.schemas.post import AuthorOut
from app.schemas.strict import StrictBody
from app.schemas.text import CommentBody
from app.schemas.time import UtcTime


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
