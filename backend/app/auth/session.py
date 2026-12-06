"""The logged-in member in the signed session cookie."""

import time

from flask import session

from app.auth.csrf_token import new_token
from app.auth.lookup import get_user
from app.auth.models import User
from app.core.flask_config import SESSION_LIFETIME

MAX_AGE = int(SESSION_LIFETIME.total_seconds())


def start_session(user_id: int) -> str:
    """Replace the whole session (no fixation); returns the new token."""
    session.clear()
    session.permanent = True
    session.update(uid=user_id, iat=int(time.time()), csrf=new_token())
    return session["csrf"]


def end_session() -> None:
    """Empty the session, which deletes the cookie (Max-Age=0)."""
    session.clear()


def _expired() -> bool:
    issued_at = session.get("iat")
    return not isinstance(issued_at, int) or (time.time() - issued_at > MAX_AGE)


def current_user() -> User | None:
    """The logged-in user; clears a stale or orphaned session."""
    user_id = session.get("uid")
    if not isinstance(user_id, int):
        return None
    user = None if _expired() else get_user(user_id)
    if user is None:
        end_session()
    return user
