"""Check a login and password; one answer for every wrong guess."""

from app.auth.lookup import find_by_email, find_by_username
from app.auth.models import User
from app.auth.passwords import verify_dummy, verify_password
from app.core.errors import InvalidCredentialsError

BAD_LOGIN = "Wrong username, email or password"


def authenticate(login: str, password: str) -> User:
    """Login is an email when it holds @, else a username (any case)."""
    user = find_by_email(login) if "@" in login else find_by_username(login)
    if user is None:
        verify_dummy(password)
        raise InvalidCredentialsError(BAD_LOGIN)
    if not verify_password(user.password_hash, password):
        raise InvalidCredentialsError(BAD_LOGIN)
    return user
