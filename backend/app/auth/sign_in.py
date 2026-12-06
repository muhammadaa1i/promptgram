"""Start a member's session and answer with the user and csrf token."""

from app.auth.models import User
from app.auth.schemas import AuthOut, UserOut
from app.auth.session import start_session


def sign_in(user: User) -> AuthOut:
    token = start_session(user.id)
    return AuthOut(user=UserOut.model_validate(user), csrf_token=token)
