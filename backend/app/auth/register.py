"""Register a user; 409 when the username or email is taken."""

from sqlalchemy.exc import IntegrityError

from app.auth.lookup import find_by_email, find_by_username
from app.auth.models import User
from app.auth.passwords import hash_password
from app.core.errors import ConflictError
from app.core.extensions import db

UNIQUE_FIELDS = {
    "uq_users_username_lower": "username",
    "uq_users_email": "email",
}


def _taken(field: str) -> ConflictError:
    return ConflictError(f"{field.capitalize()} is already taken.", field=field)


def _ensure_free(username: str, email: str) -> None:
    if find_by_username(username):
        raise _taken("username")
    if find_by_email(email):
        raise _taken("email")


def _conflict_field(err: IntegrityError) -> str:
    diag = getattr(err.orig, "diag", None)
    name = getattr(diag, "constraint_name", None)
    if name not in UNIQUE_FIELDS:
        raise err
    return UNIQUE_FIELDS[name]


def register_user(username: str, email: str, password: str) -> User:
    """Create the user; 409 when username or email is taken."""
    _ensure_free(username, email)
    user = User(
        username=username, email=email, password_hash=hash_password(password)
    )
    db.session.add(user)
    try:
        db.session.commit()
    except IntegrityError as err:
        db.session.rollback()
        raise _taken(_conflict_field(err)) from err
    return user
