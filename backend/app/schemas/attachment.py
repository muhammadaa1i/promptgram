"""The attachment object every post and upload answer carries."""

from typing import Literal

from pydantic import BaseModel

from app.core.schemas.time import UtcTime


class AttachmentOut(BaseModel):
    id: int
    post_id: int
    kind: Literal["image", "file"]
    content_type: str
    original_name: str
    size_bytes: int
    url: str
    created_at: UtcTime
