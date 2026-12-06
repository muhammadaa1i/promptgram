<<<<<<<< HEAD:backend/app/auth/bodies.py
"""Request bodies of /api/v1/auth: register and login."""
========
"""Request and response bodies of /api/v1/auth, and the public
author of a post or comment."""
>>>>>>>> origin/main:backend/app/auth/schemas.py

import re

from pydantic import Field, field_validator

from app.core.schemas.strict import StrictBody
<<<<<<<< HEAD:backend/app/auth/bodies.py
========
from app.core.schemas.time import UtcTime
>>>>>>>> origin/main:backend/app/auth/schemas.py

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
<<<<<<<< HEAD:backend/app/auth/bodies.py
========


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
>>>>>>>> origin/main:backend/app/auth/schemas.py
