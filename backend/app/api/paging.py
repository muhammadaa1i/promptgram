"""The ?cursor= query argument of list endpoints."""

from flask import request

from app.services.cursor import Cursor, decode_cursor


def cursor_arg() -> Cursor | None:
    text = request.args.get("cursor")
    return None if text is None else decode_cursor(text)
