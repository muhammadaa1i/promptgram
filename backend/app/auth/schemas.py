"""Response bodies of /api/v1/auth, and the public author of a post
or comment."""

from pydantic import BaseModel, ConfigDict

from app.core.schemas.time import UtcTime


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    username: str
    email: str
    created_at: UtcTime


class AuthOut(BaseModel):
    user: UserOut
    csrf_token: str


class CsrfOut(BaseModel):
    csrf_token: str


class AuthorOut(BaseModel):
    username: str
