"""Start a member's session and answer with the user. The session gets a
new CSRF token; the client reads it from GET /auth/csrf."""

from app.auth.models import User
from app.auth.schemas import UserOut
from app.auth.session import start_session


def sign_in(user: User) -> UserOut:
    start_session(user.id)
    return UserOut.model_validate(user)
