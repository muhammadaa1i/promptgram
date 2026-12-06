"""Attachment bytes on disk: UPLOAD_DIR/<32 random hex>, no extension."""

from pathlib import Path
from secrets import token_hex

from flask import current_app


def _dir() -> Path:
    return Path(current_app.config["UPLOAD_DIR"])


def file_path(stored_name: str) -> Path:
    return _dir() / stored_name


def save(data: bytes) -> str:
    """Write `data` under a new random name and return that name."""
    _dir().mkdir(parents=True, exist_ok=True)
    stored_name = token_hex(16)
    with file_path(stored_name).open("xb") as out:
        out.write(data)
    return stored_name


def remove(stored_names: list[str]) -> None:
    """Delete the files; one already gone is fine."""
    for stored_name in stored_names:
        file_path(stored_name).unlink(missing_ok=True)
