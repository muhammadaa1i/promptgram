"""Decide a file's type from its bytes; the name's extension must match."""

from dataclasses import dataclass
from pathlib import PurePosixPath
from typing import Literal

TEXT_SUFFIXES = {".txt", ".md", ".csv", ".json"}
SUFFIXES = {
    "image/png": {".png"},
    "image/jpeg": {".jpg", ".jpeg"},
    "image/gif": {".gif"},
    "image/webp": {".webp"},
    "application/pdf": {".pdf"},
    "text/plain": TEXT_SUFFIXES,
}
IMAGE_MAGIC = (
    (b"\x89PNG\r\n\x1a\n", "image/png"),
    (b"\xff\xd8\xff", "image/jpeg"),
    (b"GIF87a", "image/gif"),
    (b"GIF89a", "image/gif"),
)


@dataclass(frozen=True)
class MediaType:
    kind: Literal["image", "file"]
    content_type: str


def _image(data: bytes) -> MediaType | None:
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


def _text(data: bytes) -> MediaType | None:
    if _is_utf8_text(data):
        return MediaType("file", "text/plain")
    return None


def _from_bytes(data: bytes) -> MediaType | None:
    if data.startswith(b"%PDF-"):
        return MediaType("file", "application/pdf")
    return _image(data) or _text(data)


def _suffix_matches(media: MediaType, name: str) -> bool:
    """Last extension only, any case: `a.exe.png` is a .png name."""
    suffix = PurePosixPath(name).suffix.lower()
    return suffix in SUFFIXES[media.content_type]


def sniff(data: bytes, name: str) -> MediaType | None:
    """The allowed type of `data`, or None when it is not allowed or
    the name's extension does not fit that type."""
    media = _from_bytes(data)
    if media is None or not _suffix_matches(media, name):
        return None
    return media
