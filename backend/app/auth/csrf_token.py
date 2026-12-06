"""The session's CSRF token (a visitor gets one before logging in)."""

import secrets

from flask import session


def new_token() -> str:
    return secrets.token_urlsafe(32)


def ensure_csrf_token() -> str:
    """The session's CSRF token; a visitor session is made if none."""
    if "csrf" not in session:
        session.permanent = True
        session["csrf"] = new_token()
    return session["csrf"]
