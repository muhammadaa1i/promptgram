"""Base for request bodies: exact types, unknown keys rejected."""

from pydantic import BaseModel, ConfigDict


class StrictBody(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
