"""Register requests per client IP a minute, 5 unless
REGISTER_LIMIT_PER_MINUTE says otherwise (ADR 0043).

Every attempt counts, also a 409 or 422, so taken emails can't be
probed at full speed. The attempt is committed before the body is read,
so the error's rollback can't drop it.
"""

from flask import current_app
from sqlalchemy import delete, func

from app.auth.register_attempt import RegisterAttempt
from app.core.extensions import db
from app.core.limits.rate_limit import WINDOW, enforce_window, lock_ip


def count_register_attempt(ip: str) -> None:
    """429 when `ip` used up its registers for the last minute;
    otherwise record this one."""
    lock_ip(ip)
    enforce_window(
        RegisterAttempt.created_at,
        RegisterAttempt.ip == ip,
        current_app.config["REGISTER_LIMIT"],
    )
    _record(ip)


def _record(ip: str) -> None:
    db.session.execute(
        delete(RegisterAttempt).where(
            RegisterAttempt.ip == ip,
            RegisterAttempt.created_at <= func.now() - WINDOW,
        )
    )
    db.session.add(RegisterAttempt(ip=ip))
    db.session.commit()
