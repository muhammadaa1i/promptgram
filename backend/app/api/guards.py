"""Route guards. Order on a route: csrf_required, then login_required."""

import hmac
from collections.abc import Callable
from functools import wraps

from flask import g, request, session

from app.api.session import current_user
from app.services.errors import CsrfError, UnauthorizedError

CSRF_HEADER = "X-CSRF-Token"


def _csrf_ok() -> bool:
    expected = session.get("csrf")
    sent = request.headers.get(CSRF_HEADER, "")
    if not isinstance(expected, str) or not sent:
        return False
    return hmac.compare_digest(sent.encode(), expected.encode())


def csrf_required[**P, R](view: Callable[P, R]) -> Callable[P, R]:
    @wraps(view)
    def guarded(*args: P.args, **kwargs: P.kwargs) -> R:
        if not _csrf_ok():
            raise CsrfError("CSRF token is missing or wrong")
        return view(*args, **kwargs)

    return guarded


def login_required[**P, R](view: Callable[P, R]) -> Callable[P, R]:
    @wraps(view)
    def guarded(*args: P.args, **kwargs: P.kwargs) -> R:
        user = current_user()
        if user is None:
            raise UnauthorizedError("Log in first")
        g.user = user
        return view(*args, **kwargs)

    return guarded
