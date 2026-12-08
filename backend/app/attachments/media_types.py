"""Decide a file's type from its bytes; the name's extension must match
(docs/api.md, "Attachments")."""

from dataclasses import dataclass
from pathlib import PurePosixPath
from typing import Literal

IMAGE_MAGIC = (
    (b"\x89PNG\r\n\x1a\n", "image/png"),
    (b"\xff\xd8\xff", "image/jpeg"),
    (b"GIF87a", "image/gif"),
    (b"GIF89a", "image/gif"),
)
BINARY_SUFFIXES = {
    "image/png": {".png"},
    "image/jpeg": {".jpg", ".jpeg"},
    "image/gif": {".gif"},
    "image/webp": {".webp"},
    "application/pdf": {".pdf"},
}
TEXT_TYPES = {
    ".txt": "text/plain; charset=utf-8",
    ".md": "text/markdown; charset=utf-8",
}


@dataclass(frozen=True)
class MediaType:
    kind: Literal["image", "file"]
    content_type: str


def _suffix(name: str) -> str:
    """Last extension only, any case: `a.exe.png` is a .png name."""
    return PurePosixPath(name).suffix.lower()


def _binary(data: bytes) -> MediaType | None:
    if data.startswith(b"%PDF-"):
        return MediaType("file", "application/pdf")
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return MediaType("image", "image/webp")
    for magic, content_type in IMAGE_MAGIC:
        if data.startswith(magic):
            return MediaType("image", content_type)
    return None


def _is_utf8_text(data: bytes) -> bool:
    if b"\x00" in data:
        return False
    try:
        data.decode("utf-8")
    except UnicodeDecodeError:
        return False
    return True


def _text(data: bytes, suffix: str) -> MediaType | None:
    content_type = TEXT_TYPES.get(suffix)
    if content_type is None or not _is_utf8_text(data):
        return None
    return MediaType("file", content_type)


def sniff(data: bytes, name: str) -> MediaType | None:
    """The allowed type of `data`, or None when it is not allowed or
    the name's extension does not fit that type."""
    suffix = _suffix(name)
    media = _binary(data)
    if media is None:
        return _text(data, suffix)
    if suffix not in BINARY_SUFFIXES[media.content_type]:
        return None
    return media
