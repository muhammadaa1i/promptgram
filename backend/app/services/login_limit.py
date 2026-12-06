"""Failed logins per client IP, 5 a minute (ADR 0041).

Only failures count. A failure is committed on its own before the 401,
so the error's rollback can't drop it.
"""

from sqlalchemy import delete, func

from app.core.errors import InvalidCredentialsError
from app.core.extensions import db
from app.core.limits.rate_limit import WINDOW, enforce_window, lock_ip
from app.models.login_failure import LoginFailure
from app.models.user import User
from app.services.users import authenticate

FAILED_LOGINS_PER_MINUTE = 5


def enforce_login_limit(ip: str) -> None:
    """429 when `ip` failed 5 logins in the last minute."""
    lock_ip(ip)
    enforce_window(
        LoginFailure.created_at,
        LoginFailure.ip == ip,
        FAILED_LOGINS_PER_MINUTE,
    )


def authenticate_counted(ip: str, login: str, password: str) -> User:
    """authenticate(), recording a failure for `ip` when it fails."""
    try:
        return authenticate(login, password)
    except InvalidCredentialsError:
        _record_failure(ip)
        raise


def _record_failure(ip: str) -> None:
    db.session.execute(
        delete(LoginFailure).where(
            LoginFailure.ip == ip,
            LoginFailure.created_at <= func.now() - WINDOW,
        )
    )
    db.session.add(LoginFailure(ip=ip))
    db.session.commit()
