"""Each attachment use case runs its checks in the documented order
(docs/architecture.md, "Guard order"); a failing step stops the rest."""

from collections.abc import Callable
from pathlib import Path

import pytest

from app.attachments import delete_own_attachment as delete_case
from app.attachments import open_media as media_case
from app.attachments import upload_attachment as upload_case
from app.attachments.uploads import Upload
from app.core.errors import NotFoundError
from app.core.local_file_store import LocalFileStore

Calls = list[str]


def _step(
    calls: Calls, name: str, result: object = None
) -> Callable[..., object]:
    def run(*_: object) -> object:
        calls.append(name)
        return result

    return run


def _failing(calls: Calls, name: str) -> Callable[..., None]:
    def run(*_: object) -> None:
        calls.append(name)
        raise NotFoundError("stop")

    return run


@pytest.fixture
def store(tmp_path: Path) -> LocalFileStore:
    return LocalFileStore(tmp_path)


def _patch_upload(mp: pytest.MonkeyPatch, calls: Calls) -> None:
    mp.setattr(upload_case, "enforce_upload_limit", _step(calls, "limit"))
    mp.setattr(upload_case, "load_own_post", _step(calls, "found+owner"))
    mp.setattr(upload_case, "add_attachment", _step(calls, "add", "row"))


def test_upload_order(
    monkeypatch: pytest.MonkeyPatch, store: LocalFileStore
) -> None:
    calls: Calls = []
    _patch_upload(monkeypatch, calls)
    read = _step(calls, "body", Upload("a.png", b"x"))
    row = upload_case.upload_attachment(1, 2, read, store)
    assert row == "row"
    assert calls == ["limit", "found+owner", "body", "add"]


def test_upload_stops_at_the_first_failing_step(
    monkeypatch: pytest.MonkeyPatch, store: LocalFileStore
) -> None:
    calls: Calls = []
    _patch_upload(monkeypatch, calls)
    monkeypatch.setattr(
        upload_case, "load_own_post", _failing(calls, "found+owner")
    )
    with pytest.raises(NotFoundError):
        upload_case.upload_attachment(1, 2, _step(calls, "body"), store)
    assert calls == ["limit", "found+owner"]


def test_delete_order(
    monkeypatch: pytest.MonkeyPatch, store: LocalFileStore
) -> None:
    calls: Calls = []
    own = _step(calls, "found+owner", "row")
    monkeypatch.setattr(delete_case, "load_own_attachment", own)
    monkeypatch.setattr(delete_case, "delete_attachment", _step(calls, "del"))
    delete_case.delete_own_attachment(1, 2, store)
    assert calls == ["found+owner", "del"]


def test_delete_stops_when_not_found(
    monkeypatch: pytest.MonkeyPatch, store: LocalFileStore
) -> None:
    calls: Calls = []
    gone = _failing(calls, "found+owner")
    monkeypatch.setattr(delete_case, "load_own_attachment", gone)
    monkeypatch.setattr(delete_case, "delete_attachment", _step(calls, "del"))
    with pytest.raises(NotFoundError):
        delete_case.delete_own_attachment(1, 2, store)
    assert calls == ["found+owner"]


def test_media_needs_the_row_then_the_file(
    monkeypatch: pytest.MonkeyPatch, store: LocalFileStore
) -> None:
    class Row:
        stored_name = store.save(b"x")

    row = Row()
    monkeypatch.setattr(media_case, "get_attachment", lambda _: row)
    media = media_case.open_media(1, store)
    assert media.row is row
    assert media.path.read_bytes() == b"x"
