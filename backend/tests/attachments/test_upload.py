import io

import pytest
from flask import Flask

from tests.support.auth import csrf
from tests.support.files import MAX_FILE, MB, PNG, upload
from tests.support.posts import (
    BASE,
    Member,
    assert_error,
    assert_field,
    error_of,
)

MAX_ID = 2**63 - 1


def _post(member: Member) -> int:
    return member.create().get_json()["id"]


def test_exactly_5_mb_is_accepted(alice: Member) -> None:
    data = PNG + b"\x00" * (MAX_FILE - len(PNG))
    res = upload(alice, _post(alice), data)
    assert res.status_code == 201
    assert res.get_json()["size_bytes"] == MAX_FILE


def test_one_byte_over_5_mb_is_413(alice: Member) -> None:
    data = PNG + b"\x00" * (MAX_FILE + 1 - len(PNG))
    res = upload(alice, _post(alice), data)
    assert_error(res, 413, "file_too_large")
    assert error_of(res) == {
        "code": "file_too_large",
        "message": "File must be at most 5 MB.",
    }


def test_body_over_the_cap_is_413(alice: Member) -> None:
    data = PNG + b"\x00" * (6 * MB)
    res = upload(alice, _post(alice), data)
    assert_error(res, 413, "payload_too_large")


def test_a_fifth_file_is_409(alice: Member) -> None:
    post_id = _post(alice)
    for _ in range(4):
        assert upload(alice, post_id, PNG).status_code == 201
    res = upload(alice, post_id, PNG)
    assert_error(res, 409, "attachment_limit")
    assert error_of(res) == {
        "code": "attachment_limit",
        "message": "A post has at most 4 attachments.",
    }


def test_missing_file_field_is_422(alice: Member) -> None:
    post_id = _post(alice)
    res = alice.client.post(
        f"{BASE}/{post_id}/attachments",
        data={"other": (io.BytesIO(PNG), "a.png")},
        headers={"X-CSRFToken": alice.token},
    )
    assert_field(res, "file")


def test_json_body_instead_of_a_file_is_422(alice: Member) -> None:
    res = alice.send("POST", f"{BASE}/{_post(alice)}/attachments", {"a": 1})
    assert_field(res, "file")


def test_two_files_in_one_request_are_422(alice: Member) -> None:
    files = [(io.BytesIO(PNG), "a.png"), (io.BytesIO(PNG), "b.png")]
    res = alice.client.post(
        f"{BASE}/{_post(alice)}/attachments",
        data={"file": files},
        headers={"X-CSRFToken": alice.token},
    )
    assert_field(res, "file")


@pytest.mark.parametrize(
    ("sent", "kept"),
    [
        ("../../etc/passwd.png", "passwd.png"),
        ("dir/sub/photo.png", "photo.png"),
    ],
)
def test_original_name_keeps_only_the_base_name(
    alice: Member, sent: str, kept: str
) -> None:
    res = upload(alice, _post(alice), PNG, sent)
    assert res.status_code == 201
    assert res.get_json()["original_name"] == kept


@pytest.mark.parametrize("name", ["a" * 252 + ".png", "   "])
def test_bad_original_name_is_422(alice: Member, name: str) -> None:
    assert_field(upload(alice, _post(alice), PNG, name), "file")


def test_name_of_255_chars_is_kept(alice: Member) -> None:
    name = "a" * 251 + ".png"
    res = upload(alice, _post(alice), PNG, name)
    assert res.get_json()["original_name"] == name


def test_stranger_is_403(alice: Member, bob: Member) -> None:
    assert_error(upload(bob, _post(alice), PNG), 403, "forbidden")


@pytest.mark.parametrize("post_id", [999999, MAX_ID + 1])
def test_unknown_post_is_404(alice: Member, post_id: int) -> None:
    assert_error(upload(alice, post_id, PNG), 404, "not_found")


def test_logged_out_is_401(app: Flask, alice: Member) -> None:
    client = app.test_client()
    res = client.post(
        f"{BASE}/{_post(alice)}/attachments",
        data={"file": (io.BytesIO(PNG), "a.png")},
        headers={"X-CSRFToken": csrf(client)},
    )
    assert_error(res, 401, "unauthorized")


def test_missing_csrf_is_403_before_anything(alice: Member) -> None:
    res = alice.client.post(
        f"{BASE}/999999/attachments",
        data={"file": (io.BytesIO(b""), "a.png")},
    )
    assert_error(res, 403, "csrf_failed")


def test_stranger_is_403_before_the_file_is_checked(
    alice: Member, bob: Member
) -> None:
    assert_error(upload(bob, _post(alice), b"bad"), 403, "forbidden")
