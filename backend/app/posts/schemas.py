"""Request and response bodies of posts, feeds and profiles."""

from typing import Any, Self

from pydantic import BaseModel, field_validator, model_validator

from app.attachments.schemas import AttachmentOut
from app.core.schemas.strict import StrictBody
from app.core.schemas.text import Model, Notes, Prompt, Title
from app.core.schemas.time import UtcTime

REQUIRED_ON_PATCH = ("title", "prompt", "model")


class PostCreate(StrictBody):
    title: Title
    prompt: Prompt
    model: Model
    notes: Notes = None


class PostPatch(StrictBody):
    title: Title | None = None
    prompt: Prompt | None = None
    model: Model | None = None
    notes: Notes = None

    @field_validator(*REQUIRED_ON_PATCH, mode="before")
    @classmethod
    def _not_null(cls, value: Any) -> Any:
        if value is None:
            raise ValueError("must not be null")
        return value

    @model_validator(mode="after")
    def _not_empty(self) -> Self:
        if not self.model_fields_set:
            raise ValueError("give at least one field")
        return self

    def changes(self) -> dict[str, str | None]:
        return self.model_dump(exclude_unset=True)


class AuthorOut(BaseModel):
    username: str


class PostOut(BaseModel):
    id: int
    author: AuthorOut
    title: str
    prompt: str
    model: str
    notes: str | None
    created_at: UtcTime
    edited_at: UtcTime | None
    like_count: int
    comment_count: int
    liked_by_me: bool
    attachments: list[AttachmentOut]


class PostPage(BaseModel):
    items: list[PostOut]
    next_cursor: str | None


class ProfileOut(BaseModel):
    username: str
    created_at: UtcTime
    post_count: int
