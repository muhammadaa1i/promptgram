"""Request and response bodies of /api/v1/auth."""

import re
from datetime import UTC, datetime

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_serializer,
    field_validator,
)

USERNAME_RE = re.compile(r"[A-Za-z0-9_]{3,30}")
EMAIL_RE = re.compile(r"[^@\s]+@[^@\s]+\.[^@\s]+")
EMAIL_MAX = 254


class StrictBody(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)


class RegisterBody(StrictBody):
    username: str
    email: str
    password: str = Field(min_length=8, max_length=128)

    @field_validator("username")
    @classmethod
    def _username(cls, value: str) -> str:
        if not USERNAME_RE.fullmatch(value):
            raise ValueError("must be 3-30 letters, digits or _")
        return value

    @field_validator("email")
    @classmethod
    def _email(cls, value: str) -> str:
        email = value.strip().lower()
        if "\x00" in email:
            raise ValueError("must not contain NUL characters")
        if len(email) > EMAIL_MAX or not EMAIL_RE.fullmatch(email):
            raise ValueError("must be a valid email address")
        return email


class LoginBody(StrictBody):
    login: str = Field(min_length=1, max_length=EMAIL_MAX)
    password: str = Field(min_length=1, max_length=128)

    @field_validator("login")
    @classmethod
    def _login(cls, value: str) -> str:
        if "\x00" in value:
            raise ValueError("must not contain NUL characters")
        return value


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    username: str
    email: str
    created_at: datetime

    @field_serializer("created_at")
    def _utc(self, value: datetime) -> str:
        utc = value.astimezone(UTC).isoformat(timespec="seconds")
        return utc.replace("+00:00", "Z")


class AuthOut(BaseModel):
    user: UserOut
    csrf_token: str


class CsrfOut(BaseModel):
    csrf_token: str
