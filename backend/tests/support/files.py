"""Sample file bytes by magic number, and an upload helper."""

import io

from werkzeug.test import TestResponse

from tests.support.posts import BASE, Member

MB = 1024 * 1024
MAX_FILE = 5 * MB

PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 32
JPEG = b"\xff\xd8\xff\xe0" + b"\x00" * 32
GIF = b"GIF89a" + b"\x00" * 32
WEBP = b"RIFF\x24\x00\x00\x00WEBPVP8 " + b"\x00" * 32
PDF = b"%PDF-1.7\n" + b"\x00\x01binary"
TEXT = "# Notes\n  indented ✓\n".encode()
EXE = b"MZ\x90\x00\x03\x00\x00\x00" + b"\x00" * 32
ELF = b"\x7fELF\x02\x01\x01" + b"\x00" * 32
SVG = b'<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>'
ZIP = b"PK\x03\x04" + b"\x00" * 32


def upload(
    member: Member, post_id: int, data: bytes, name: str = "a.png"
) -> TestResponse:
    form = {"file": (io.BytesIO(data), name)}
    return member.client.post(
        f"{BASE}/{post_id}/attachments",
        data=form,
        content_type="multipart/form-data",
        headers={"X-CSRF-Token": member.token},
    )
