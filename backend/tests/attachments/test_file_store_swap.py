"""Uploads, media and deletes go through the installed FileStore, so a
test (or another backend) can swap it without touching the services."""

from pathlib import Path

import pytest
from flask import Flask

from app.core.local_file_store import LocalFileStore
from app.core.storage import EXTENSION
from tests.support.files import PNG, upload
from tests.support.posts import Member


class RecordingStore(LocalFileStore):
    def __init__(self, root: Path) -> None:
        super().__init__(root)
        self.saved: list[str] = []
        self.removed: list[str] = []

    def save(self, data: bytes) -> str:
        name = super().save(data)
        self.saved.append(name)
        return name

    def remove(self, stored_names: list[str]) -> None:
        self.removed.extend(stored_names)
        super().remove(stored_names)


def test_the_api_uses_the_installed_store(
    app: Flask,
    alice: Member,
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    store = RecordingStore(tmp_path)
    monkeypatch.setitem(app.extensions, EXTENSION, store)
    post_id = alice.create().get_json()["id"]
    att_id = upload(alice, post_id, PNG).get_json()["id"]
    assert len(store.saved) == 1
    assert alice.client.get(f"/api/v1/media/{att_id}").data == PNG
    res = alice.send("DELETE", f"/api/v1/attachments/{att_id}")
    assert res.status_code == 204
    assert store.removed == store.saved
    assert list(tmp_path.iterdir()) == []
