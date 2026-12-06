"""Per-member write limits counted from rows of the last minute."""

import math
from datetime import timedelta

from sqlalchemy import ColumnElement, FromClause, func, select
from sqlalchemy.orm import InstrumentedAttribute

from app.extensions import db
from app.services.errors import RateLimitedError

WINDOW = timedelta(minutes=1)


def _lock(member_id: int) -> None:
    """Serialize one member's writes until commit, so 2 racers can't
    both pass the count."""
    db.session.execute(select(func.pg_advisory_xact_lock(member_id)))


def enforce_limit(
    owner: InstrumentedAttribute[int],
    created: InstrumentedAttribute,
    member_id: int,
    limit: int,
    source: FromClause | None = None,
    only: ColumnElement[bool] | None = None,
) -> None:
    """429 when the member made `limit` rows in the last minute.

    `source` is the FROM when owner and time live in different tables;
    `only` narrows the rows counted (one kind of write event).
    """
    _lock(member_id)
    since = func.now() - WINDOW
    query = select(func.count(), func.min(created), func.now()).where(
        owner == member_id, created > since
    )
    if source is not None:
        query = query.select_from(source)
    if only is not None:
        query = query.where(only)
    count, oldest, now = db.session.execute(query).one()
    if count < limit:
        return
    wait = (oldest + WINDOW - now).total_seconds()
    raise RateLimitedError(
        "Too many requests, try again later", max(1, math.ceil(wait))
    )
