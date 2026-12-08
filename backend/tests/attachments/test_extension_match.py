"""The name's last extension must fit the type sniffed from the bytes.
Checked directly on `sniff`, so it needs no database."""

import pytest

from app.attachments.media_types import sniff
from tests.support.files import GIF, JPEG, PDF, PNG, TEXT, WEBP


@pytest.mark.parametrize(
    ("data", "name", "content_type"),
    [
        (PNG, "a.png", "image/png"),
        (PNG, "A.PNG", "image/png"),
        (PNG, "a.exe.png", "image/png"),
        (JPEG, "a.jpg", "image/jpeg"),
        (JPEG, "a.JPEG", "image/jpeg"),
        (GIF, "a.Gif", "image/gif"),
        (WEBP, "a.webp", "image/webp"),
        (PDF, "a.PDF", "application/pdf"),
        (TEXT, "a.txt", "text/plain; charset=utf-8"),
        (TEXT, "a.MD", "text/markdown; charset=utf-8"),
    ],
)
def test_matching_extension_is_accepted(
    data: bytes, name: str, content_type: str
) -> None:
    media = sniff(data, name)
    assert media is not None
    assert media.content_type == content_type


@pytest.mark.parametrize(
    ("data", "name"),
    [
        (PNG, "x.exe"),
        (PNG, "a.jpg"),
        (PNG, "a.png.exe"),
        (PNG, "noextension"),
        (PNG, ".png"),
        (PNG, "a."),
        (JPEG, "a.png"),
        (PDF, "a.bin"),
        (TEXT, "a.png"),
        (TEXT, "a.csv"),
        (TEXT, "a.json"),
        (TEXT, "noextension"),
        (PNG, "a.txt"),
    ],
)
def test_wrong_or_missing_extension_is_refused(data: bytes, name: str) -> None:
    assert sniff(data, name) is None
