from pathlib import Path

import pytest
from flask import Flask

from app.attachments.add import add_attachment
from app.core.extensions import db
from app.core.storage import file_store
from tests.support.files import PNG
from tests.support.posts import Member


def test_failed_commit_removes_the_saved_file(
    app: Flask, alice: Member, monkeypatch: pytest.MonkeyPatch
) -> None:
    post_id = alice.create().get_json()["id"]
    uploads = Path(app.config["UPLOAD_DIR"])
    before = set(uploads.iterdir()) if uploads.exists() else set()

    def broken_commit() -> None:
        raise RuntimeError("db went away")

    with app.app_context():
        monkeypatch.setattr(db.session, "commit", broken_commit)
        with pytest.raises(RuntimeError):
            add_attachment(file_store(), post_id, alice.id, "a.png", PNG)
    assert set(uploads.iterdir()) == before
