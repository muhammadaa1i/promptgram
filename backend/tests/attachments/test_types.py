import pytest

from tests.support.files import (
    ELF,
    EXE,
    GIF,
    JPEG,
    PDF,
    PNG,
    SVG,
    TEXT,
    WEBP,
    ZIP,
    upload,
)
from tests.support.posts import (
    Member,
    assert_error,
    assert_field,
    error_of,
)


@pytest.mark.parametrize(
    ("data", "name", "kind", "content_type"),
    [
        (PNG, "a.png", "image", "image/png"),
        (JPEG, "photo.jpg", "image", "image/jpeg"),
        (GIF, "a.gif", "image", "image/gif"),
        (WEBP, "a.webp", "image", "image/webp"),
        (PNG, "SHOUT.PNG", "image", "image/png"),
        (PNG, "a.exe.png", "image", "image/png"),
        (JPEG, "photo.jpeg", "image", "image/jpeg"),
        (PDF, "paper.pdf", "file", "application/pdf"),
        (TEXT, "notes.txt", "file", "text/plain; charset=utf-8"),
        (TEXT, "README.MD", "file", "text/markdown; charset=utf-8"),
    ],
)
def test_allowed_type_comes_from_the_bytes(
    alice: Member, data: bytes, name: str, kind: str, content_type: str
) -> None:
    post_id = alice.create().get_json()["id"]
    res = upload(alice, post_id, data, name)
    assert res.status_code == 201, res.get_json()
    body = res.get_json()
    assert body["kind"] == kind
    assert body["content_type"] == content_type
    assert body["original_name"] == name
    assert body["size_bytes"] == len(data)
    assert body["post_id"] == post_id
    assert body["url"] == f"/api/v1/media/{body['id']}"
    assert body["created_at"].endswith("Z")


@pytest.mark.parametrize(
    ("data", "name"),
    [
        (EXE, "setup.exe"),
        (EXE, "cat.png"),
        (PNG, "x.exe"),
        (PNG, "a.jpg"),
        (PNG, "a.png.exe"),
        (PNG, "noextension"),
        (PDF, "paper.bin"),
        (ELF, "tool"),
        (SVG, "logo.svg"),
        (ZIP, "a.zip"),
        (b"#!/bin/sh\nrm -rf /\n", "run.sh"),
        (b"print(1)\n", "a.py"),
        (b"text\x00with nul", "a.txt"),
        (b"\xff\xfe not utf-8", "a.txt"),
        (b"plain", "noextension"),
        (b"a,b\n1,2\n", "data.csv"),
        (b'{"a": 1}', "data.json"),
    ],
)
def test_other_files_are_415(alice: Member, data: bytes, name: str) -> None:
    post_id = alice.create().get_json()["id"]
    res = upload(alice, post_id, data, name)
    assert_error(res, 415, "unsupported_file_type")
    assert error_of(res) == {
        "code": "unsupported_file_type",
        "message": "This file type is not allowed.",
    }


def test_empty_file_is_422(alice: Member) -> None:
    post_id = alice.create().get_json()["id"]
    assert_field(upload(alice, post_id, b"", "empty.txt"), "file")
