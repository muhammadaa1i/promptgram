"""Request bodies of post create and edit."""

from typing import Any, Self

from pydantic import field_validator, model_validator

from app.core.schemas.strict import StrictBody
from app.core.schemas.text import Description, Model, Prompt, Title

REQUIRED_ON_PATCH = ("title", "prompt")


class PostCreate(StrictBody):
    title: Title
    prompt: Prompt
    model: Model = None
    description: Description = None


class PostPatch(StrictBody):
    title: Title | None = None
    prompt: Prompt | None = None
    model: Model = None
    description: Description = None

    @field_validator(*REQUIRED_ON_PATCH, mode="before")
    @classmethod
    def _not_null(cls, value: Any) -> Any:
        if value is None:
            raise ValueError("Must not be empty.")
        return value

    @model_validator(mode="after")
    def _not_empty(self) -> Self:
        if not self.model_fields_set:
            raise ValueError("Give at least one field.")
        return self

    def changes(self) -> dict[str, str | None]:
        return self.model_dump(exclude_unset=True)
