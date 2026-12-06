from datetime import UTC, datetime

from app.services.cursor import Cursor, decode_cursor, encode_cursor


def test_round_trip_keeps_microseconds() -> None:
    cursor = Cursor(datetime(2026, 1, 2, 3, 4, 5, 6, tzinfo=UTC), 42)
    assert decode_cursor(encode_cursor(cursor)) == cursor


def test_cursor_is_url_safe() -> None:
    cursor = Cursor(datetime(2026, 1, 2, tzinfo=UTC), 2**62)
    text = encode_cursor(cursor)
    assert text.isascii()
    assert not set(text) & set("+/=?&")
