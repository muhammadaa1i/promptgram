"""The answer of bookmark and unbookmark."""

from pydantic import BaseModel


class BookmarkOut(BaseModel):
    bookmarked: bool
