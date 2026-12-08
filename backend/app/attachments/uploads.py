"""Read the one multipart `file` of an upload request, within limits."""

from dataclasses import dataclass

from flask import current_app, request
from werkzeug.datastructures import FileStorage

from app.core.errors import BodyError, FileTooLargeError
from app.core.flask_config import MIB

CHUNK = 64 * 1024
MAX_NAME = 255


@dataclass(frozen=True)
class Upload:
    name: str
    data: bytes


def _bad(message: str) -> BodyError:
    return BodyError(message, field="file")


def _one_file() -> FileStorage:
    files = request.files.getlist("file")
    if len(files) != 1:
        raise _bad("Send exactly one file in the field `file`.")
    return files[0]


def clean_name(raw: str) -> str:
    """Base name only, without control characters."""
    printable = "".join(ch for ch in raw if ch.isprintable())
    name = printable.replace("\\", "/").rsplit("/", 1)[-1].strip()
    if not name:
        raise _bad("Needs a file name.")
    if len(name) > MAX_NAME:
        raise _bad(f"Name must be at most {MAX_NAME} characters.")
    return name


def _read_capped(file: FileStorage) -> bytes:
    """Stop at the limit + 1 byte, so a huge file is never read whole."""
    limit: int = current_app.config["MAX_UPLOAD_BYTES"]
    data = bytearray()
    while len(data) <= limit:
        chunk = file.stream.read(CHUNK)
        if not chunk:
            break
        data += chunk
    if len(data) > limit:
        raise FileTooLargeError(f"File must be at most {limit // MIB} MB.")
    if not data:
        raise _bad("Must not be empty.")
    return bytes(data)


def read_upload() -> Upload:
    file = _one_file()
    name = clean_name(file.filename or "")
    return Upload(name=name, data=_read_capped(file))
