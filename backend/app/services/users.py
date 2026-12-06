"""Register, authenticate and load users."""

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError

from app.core.errors import ConflictError, InvalidCredentialsError
from app.core.extensions import db
from app.models.user import User
from app.services.passwords import hash_password, verify_dummy, verify_password

BAD_LOGIN = "Wrong username, email or password"
UNIQUE_FIELDS = {
    "uq_users_username_lower": "username",
    "uq_users_email": "email",
}


def _taken(field: str) -> ConflictError:
    return ConflictError(f"{field}: is already taken", field=field)


def find_by_username(username: str) -> User | None:
    query = select(User).where(func.lower(User.username) == username.lower())
    return db.session.scalars(query).first()


def _by_email(email: str) -> User | None:
    query = select(User).where(User.email == email.strip().lower())
    return db.session.scalars(query).first()


def _ensure_free(username: str, email: str) -> None:
    if find_by_username(username):
        raise _taken("username")
    if _by_email(email):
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


def authenticate(login: str, password: str) -> User:
    """Login is an email when it holds @, else a username (any case)."""
    user = _by_email(login) if "@" in login else find_by_username(login)
    if user is None:
        verify_dummy(password)
        raise InvalidCredentialsError(BAD_LOGIN)
    if not verify_password(user.password_hash, password):
        raise InvalidCredentialsError(BAD_LOGIN)
    return user


def get_user(user_id: int) -> User | None:
    return db.session.get(User, user_id)
