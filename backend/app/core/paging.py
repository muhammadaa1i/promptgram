"""The ?cursor= and on/off query arguments of list endpoints."""

from flask import request

from app.core.cursor import Cursor, decode_cursor
from app.core.errors import BodyError


def cursor_arg() -> Cursor | None:
    text = request.args.get("cursor")
    return None if text is None else decode_cursor(text)


def flag_arg(name: str) -> bool:
    """?name=1 is on; missing, empty or 0 is off; anything else 422."""
    text = request.args.get(name, "")
    if text not in ("", "0", "1"):
        raise BodyError("Must be 0 or 1.", field=name)
    return text == "1"
