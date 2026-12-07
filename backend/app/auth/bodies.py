"""Request bodies of /api/v1/auth: register and login."""

import re

from pydantic import Field, field_validator

from app.core.schemas.strict import StrictBody

USERNAME_RE = re.compile(r"[A-Za-z0-9_]{3,30}")
EMAIL_RE = re.compile(r"[^@\s]+@[^@\s]+\.[^@\s]+")
EMAIL_MAX = 254


class RegisterBody(StrictBody):
    username: str
    email: str
    password: str = Field(min_length=8, max_length=128)

    @field_validator("username")
    @classmethod
    def _username(cls, value: str) -> str:
        if not USERNAME_RE.fullmatch(value):
            raise ValueError("Must be 3 to 30 letters, digits or _.")
        return value

    @field_validator("email")
    @classmethod
    def _email(cls, value: str) -> str:
        email = value.strip().lower()
        if "\x00" in email:
            raise ValueError("Must not contain NUL characters.")
        if len(email) > EMAIL_MAX or not EMAIL_RE.fullmatch(email):
            raise ValueError("Must be a valid email address.")
        return email


class LoginBody(StrictBody):
    identifier: str = Field(min_length=1, max_length=EMAIL_MAX)
    password: str = Field(min_length=1, max_length=128)

    @field_validator("identifier")
    @classmethod
    def _identifier(cls, value: str) -> str:
        if "\x00" in value:
            raise ValueError("Must not contain NUL characters.")
        return value
