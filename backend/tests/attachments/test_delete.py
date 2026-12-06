from pathlib import Path

import pytest
from flask import Flask

from app.attachments.models import Attachment
from app.core.extensions import db
from tests.support.files import PNG, TEXT, upload
from tests.support.posts import BASE, Member, assert_error

MAX_ID = 2**63 - 1


def _file_of(app: Flask, attachment_id: int) -> Path:
    with app.app_context():
        row = db.session.get(Attachment, attachment_id)
        assert row is not None
        return Path(app.config["UPLOAD_DIR"]) / row.stored_name


def _attach(member: Member, data: bytes = PNG) -> tuple[int, int]:
    post_id = member.create().get_json()["id"]
    return post_id, upload(member, post_id, data).get_json()["id"]


def test_author_deletes_row_and_file(app: Flask, alice: Member) -> None:
    _, att_id = _attach(alice)
    path = _file_of(app, att_id)
    assert path.read_bytes() == PNG
    res = alice.send("DELETE", f"/api/v1/attachments/{att_id}")
    assert res.status_code == 204
    assert res.get_data() == b""
    assert not path.exists()
    assert_error(alice.get(f"/api/v1/media/{att_id}"), 404, "not_found")


def test_stranger_cannot_delete(app: Flask, alice: Member, bob: Member) -> None:
    _, att_id = _attach(alice)
    res = bob.send("DELETE", f"/api/v1/attachments/{att_id}")
    assert_error(res, 403, "forbidden")
    assert _file_of(app, att_id).exists()


@pytest.mark.parametrize("att_id", [999999, MAX_ID + 1])
def test_unknown_attachment_is_404(alice: Member, att_id: int) -> None:
    res = alice.send("DELETE", f"/api/v1/attachments/{att_id}")
    assert_error(res, 404, "not_found")


def test_delete_needs_csrf(alice: Member) -> None:
    _, att_id = _attach(alice)
    res = alice.client.delete(f"/api/v1/attachments/{att_id}")
    assert_error(res, 403, "csrf_failed")


def test_deleting_the_post_removes_its_files(app: Flask, alice: Member) -> None:
    post_id, first = _attach(alice)
    second = upload(alice, post_id, TEXT, "a.txt").get_json()["id"]
    paths = [_file_of(app, first), _file_of(app, second)]
    assert alice.send("DELETE", f"{BASE}/{post_id}").status_code == 204
    assert not any(path.exists() for path in paths)
    with app.app_context():
        assert db.session.query(Attachment).count() == 0


def test_a_missing_file_does_not_block_delete(
    app: Flask, alice: Member
) -> None:
    _, att_id = _attach(alice)
    _file_of(app, att_id).unlink()
    res = alice.send("DELETE", f"/api/v1/attachments/{att_id}")
    assert res.status_code == 204
