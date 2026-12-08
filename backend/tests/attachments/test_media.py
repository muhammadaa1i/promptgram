import pytest
from flask import Flask

from app.attachments.models import Attachment
from app.core.extensions import db
from app.core.storage import file_store
from tests.support.files import PDF, PNG, SVG, TEXT, upload
from tests.support.posts import Member, assert_error

MAX_ID = 2**63 - 1


def _attach(member: Member, data: bytes, name: str) -> int:
    post_id = member.create().get_json()["id"]
    return upload(member, post_id, data, name).get_json()["id"]


def _media(member: Member, att_id: int):
    return member.get(f"/api/v1/media/{att_id}")


def test_image_is_inline(alice: Member, bob: Member) -> None:
    res = _media(bob, _attach(alice, PNG, "cat.png"))
    assert res.status_code == 200
    assert res.get_data() == PNG
    assert res.headers["Content-Type"] == "image/png"
    assert res.headers["Content-Disposition"] == "inline; filename=cat.png"
    assert res.headers["X-Content-Type-Options"] == "nosniff"
    assert res.headers["Cache-Control"] == "private, max-age=86400"


def test_pdf_is_a_download(alice: Member) -> None:
    res = _media(alice, _attach(alice, PDF, "paper.pdf"))
    assert res.get_data() == PDF
    assert res.headers["Content-Type"] == "application/pdf"
    assert res.headers["Content-Disposition"] == (
        "attachment; filename=paper.pdf"
    )


def test_markdown_is_a_text_download(alice: Member) -> None:
    res = _media(alice, _attach(alice, SVG, "looks-like.md"))
    assert res.get_data() == SVG
    assert res.headers["Content-Type"] == "text/markdown; charset=utf-8"
    assert res.headers["Content-Disposition"].startswith("attachment;")


def test_txt_has_one_charset(alice: Member) -> None:
    res = _media(alice, _attach(alice, TEXT, "notes.txt"))
    assert res.headers["Content-Type"] == "text/plain; charset=utf-8"


def test_unicode_name_is_encoded(alice: Member) -> None:
    res = _media(alice, _attach(alice, TEXT, "заметки.txt"))
    disposition = res.headers["Content-Disposition"]
    assert "filename*=UTF-8''" in disposition


def test_logged_out_is_401(app: Flask, alice: Member) -> None:
    att_id = _attach(alice, PNG, "a.png")
    res = app.test_client().get(f"/api/v1/media/{att_id}")
    assert_error(res, 401, "unauthorized")


@pytest.mark.parametrize("att_id", [999999, MAX_ID + 1])
def test_unknown_media_is_404(alice: Member, att_id: int) -> None:
    assert_error(_media(alice, att_id), 404, "not_found")


def test_file_missing_on_disk_is_404(app: Flask, alice: Member) -> None:
    att_id = _attach(alice, PNG, "gone.png")
    with app.app_context():
        row = db.session.get(Attachment, att_id)
        file_store().path(row.stored_name).unlink()
    assert_error(_media(alice, att_id), 404, "not_found")
