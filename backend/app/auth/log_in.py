"""Use case: a member logs in. Limit first, then the body, then the
counted password check."""

from collections.abc import Callable

from app.auth.bodies import LoginBody
from app.auth.login_limit import authenticate_counted, enforce_login_limit
from app.auth.schemas import UserOut
from app.auth.sign_in import sign_in


def log_in(ip: str, read_body: Callable[[], LoginBody]) -> UserOut:
    enforce_login_limit(ip)
    body = read_body()
    return sign_in(authenticate_counted(ip, body.identifier, body.password))
