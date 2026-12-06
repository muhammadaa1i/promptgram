"""Rate limits counted from write events (ADR 0040).

An event is written with each created item and kept for the window,
so deleting the item does not give the slot back.
"""

from typing import Literal

from sqlalchemy import delete, func

from app.core.extensions import db
from app.core.limits.rate_limit import WINDOW, enforce_limit
from app.core.limits.write_event import WriteEvent

Kind = Literal["comment", "post", "upload"]


def enforce_event_limit(member_id: int, kind: Kind, limit: int) -> None:
    """429 when the member created `limit` items of `kind` in a minute."""
    enforce_limit(
        WriteEvent.user_id,
        WriteEvent.created_at,
        member_id,
        limit,
        only=WriteEvent.kind == kind,
    )


def record_event(member_id: int, kind: Kind) -> None:
    """Add the event in the caller's transaction and drop this member's
    expired ones (same index, so the prune stays cheap)."""
    db.session.execute(
        delete(WriteEvent).where(
            WriteEvent.user_id == member_id,
            WriteEvent.kind == kind,
            WriteEvent.created_at <= func.now() - WINDOW,
        )
    )
    db.session.add(WriteEvent(user_id=member_id, kind=kind))
