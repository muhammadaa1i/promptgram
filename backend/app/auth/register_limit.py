"""Register requests per client IP, 5 a minute (ADR 0043).

Every attempt counts, also a 409 or 422, so taken emails can't be
probed at full speed. The attempt is committed before the body is read,
so the error's rollback can't drop it.
"""

from sqlalchemy import delete, func

from app.auth.register_attempt import RegisterAttempt
from app.core.extensions import db
from app.core.limits.rate_limit import WINDOW, enforce_window, lock_ip

REGISTERS_PER_MINUTE = 5


def count_register_attempt(ip: str) -> None:
    """429 when `ip` sent 5 registers in the last minute; otherwise
    record this one."""
    lock_ip(ip)
    enforce_window(
        RegisterAttempt.created_at,
        RegisterAttempt.ip == ip,
        REGISTERS_PER_MINUTE,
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
