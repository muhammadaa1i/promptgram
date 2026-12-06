"""Times leave the API as ISO 8601 UTC with a Z."""

from datetime import UTC, datetime
from typing import Annotated

from pydantic import PlainSerializer


def to_utc_text(value: datetime) -> str:
    utc = value.astimezone(UTC).isoformat(timespec="seconds")
    return utc.replace("+00:00", "Z")


UtcTime = Annotated[datetime, PlainSerializer(to_utc_text)]
