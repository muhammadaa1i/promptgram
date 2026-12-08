"""Use case: a visitor registers and is logged in. Limit (counts the
attempt), then body, then save."""

from collections.abc import Callable

from app.auth.bodies import RegisterBody
from app.auth.register import register_user
from app.auth.register_limit import count_register_attempt
from app.auth.schemas import UserOut
from app.auth.sign_in import sign_in


def register_member(ip: str, read_body: Callable[[], RegisterBody]) -> UserOut:
    count_register_attempt(ip)
    body = read_body()
    user = register_user(body.username, body.email, body.password)
    return sign_in(user)
