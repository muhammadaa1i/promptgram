"""Write limits counted from rows of the last minute."""

import math
from datetime import timedelta

from sqlalchemy import ColumnElement, func, select
from sqlalchemy.orm import InstrumentedAttribute

from app.core.errors import RateLimitedError
from app.core.extensions import db

WINDOW = timedelta(minutes=1)
TOO_MANY = "Too many requests"  # spec 04-api.md, error table
# First key of the two-key advisory lock; never meets one-key locks.
IP_LOCK_SPACE = 41


def lock_member(member_id: int) -> None:
    """Serialize one member's writes until commit, so 2 racers can't
    both pass the count."""
    db.session.execute(select(func.pg_advisory_xact_lock(member_id)))


def lock_ip(ip: str) -> None:
    """Same as lock_member, for requests from one client IP."""
    key = func.hashtext(ip)
    db.session.execute(select(func.pg_advisory_xact_lock(IP_LOCK_SPACE, key)))


def enforce_window(
    created: InstrumentedAttribute,
    rows: ColumnElement[bool],
    limit: int,
) -> None:
    """429 when `rows` holds `limit` rows created in the last minute."""
    since = func.now() - WINDOW
    query = select(func.count(), func.min(created), func.now()).where(
        rows, created > since
    )
    count, oldest, now = db.session.execute(query).one()
    if count < limit:
        return
    wait = (oldest + WINDOW - now).total_seconds()
    raise RateLimitedError(TOO_MANY, max(1, math.ceil(wait)))


def enforce_limit(
    owner: InstrumentedAttribute[int],
    created: InstrumentedAttribute,
    member_id: int,
    limit: int,
    only: ColumnElement[bool],
) -> None:
    """429 when the member made `limit` rows in the last minute.

    `only` narrows the rows counted (one kind of write event).
    """
    lock_member(member_id)
    enforce_window(created, (owner == member_id) & only, limit)
