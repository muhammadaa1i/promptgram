"""Request and response bodies of comments."""

from pydantic import BaseModel

from app.auth.schemas import AuthorOut
from app.core.schemas.strict import StrictBody
from app.core.schemas.text import CommentBody
from app.core.schemas.time import UtcTime


class CommentCreate(StrictBody):
    body: CommentBody


class CommentEdit(StrictBody):
    """Same rules as create."""

    body: CommentBody


class CommentOut(BaseModel):
    id: int
    post_id: int
    author: AuthorOut
    body: str
    created_at: UtcTime
    edited_at: UtcTime | None


class CommentPageOut(BaseModel):
    items: list[CommentOut]
    next_cursor: str | None
