"""Keyset cursors: base64url JSON {"t": created_at, "id": id}."""

import base64
import binascii
import json
import re
from dataclasses import dataclass
from datetime import datetime
from typing import Any

from app.services.errors import BodyError

MAX_ID = 2**63 - 1
CURSOR_RE = re.compile(r"[A-Za-z0-9_-]+")


@dataclass(frozen=True)
class Cursor:
    created_at: datetime
    id: int


def encode_cursor(cursor: Cursor) -> str:
    data = {"t": cursor.created_at.isoformat(), "id": cursor.id}
    raw = base64.urlsafe_b64encode(json.dumps(data).encode())
    return raw.decode().rstrip("=")


def _bad() -> BodyError:
    return BodyError("cursor: is not a valid page cursor", field="cursor")


def _load(text: str) -> Any:
    if not CURSOR_RE.fullmatch(text):
        raise _bad()
    padded = text + "=" * (-len(text) % 4)
    try:
        return json.loads(base64.urlsafe_b64decode(padded))
    except (binascii.Error, ValueError) as err:
        raise _bad() from err


def _time(value: Any) -> datetime:
    if not isinstance(value, str):
        raise _bad()
    try:
        moment = datetime.fromisoformat(value)
    except ValueError as err:
        raise _bad() from err
    if moment.tzinfo is None:
        raise _bad()
    return moment


def _id(value: Any) -> int:
    if type(value) is not int or not 1 <= value <= MAX_ID:
        raise _bad()
    return value


def decode_cursor(text: str) -> Cursor:
    """Raises 422 (field cursor) for anything we did not encode."""
    data = _load(text)
    if not isinstance(data, dict) or set(data) != {"t", "id"}:
        raise _bad()
    return Cursor(_time(data["t"]), _id(data["id"]))
