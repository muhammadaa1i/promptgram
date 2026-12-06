"""Use case: a visitor registers and is logged in. Body, then save."""

from collections.abc import Callable

from app.auth.bodies import RegisterBody
from app.auth.register import register_user
from app.auth.schemas import UserOut
from app.auth.sign_in import sign_in


def register_member(read_body: Callable[[], RegisterBody]) -> UserOut:
    body = read_body()
    user = register_user(body.username, body.email, body.password)
    return sign_in(user)
