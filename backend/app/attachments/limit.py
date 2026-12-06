"""At most UPLOADS_PER_MINUTE uploads per member."""

from app.core.limits.write_events import enforce_event_limit

UPLOADS_PER_MINUTE = 20


def enforce_upload_limit(member_id: int) -> None:
    enforce_event_limit(member_id, "upload", UPLOADS_PER_MINUTE)
