"""Each post use case runs its steps in the documented order
(docs/architecture.md, "Guard order"); a failing step stops the rest."""

from collections.abc import Callable
from pathlib import Path
from types import SimpleNamespace

import pytest

from app.core.errors import NotFoundError
from app.core.local_file_store import LocalFileStore
from app.http.posts import delete_own_post as delete_case
from app.http.posts import edit_own_post as edit_case
from app.http.posts import post_view as view_case
from app.http.posts import publish_post as publish_case
from app.http.posts import show_post as show_case

Calls = list[str]
POST = SimpleNamespace(id=7)
BODY = SimpleNamespace(model_dump=dict, changes=dict)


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


def _patch_view(mp: pytest.MonkeyPatch, module: object, calls: Calls) -> None:
    mp.setattr(module, "post_view", _step(calls, "view", "view"))


def test_publish_order(monkeypatch: pytest.MonkeyPatch) -> None:
    calls: Calls = []
    monkeypatch.setattr(
        publish_case, "enforce_post_limit", _step(calls, "limit")
    )
    monkeypatch.setattr(publish_case, "create_post", _step(calls, "save", 7))
    _patch_view(monkeypatch, publish_case, calls)
    view = publish_case.publish_post(1, _step(calls, "body", BODY))
    assert view == "view"
    assert calls == ["limit", "body", "save", "view"]


def test_publish_stops_at_the_limit(monkeypatch: pytest.MonkeyPatch) -> None:
    calls: Calls = []
    monkeypatch.setattr(
        publish_case, "enforce_post_limit", _failing(calls, "limit")
    )
    with pytest.raises(NotFoundError):
        publish_case.publish_post(1, _step(calls, "body", BODY))
    assert calls == ["limit"]


def test_show_order(monkeypatch: pytest.MonkeyPatch) -> None:
    calls: Calls = []
    monkeypatch.setattr(show_case, "ensure_post_id", _step(calls, "id"))
    _patch_view(monkeypatch, show_case, calls)
    assert show_case.show_post(7, 1) == "view"
    assert calls == ["id", "view"]


def _patch_edit(mp: pytest.MonkeyPatch, calls: Calls) -> None:
    mp.setattr(edit_case, "load_own_post", _step(calls, "found+owner", POST))
    mp.setattr(edit_case, "update_post", _step(calls, "save"))
    _patch_view(mp, edit_case, calls)


def test_edit_order(monkeypatch: pytest.MonkeyPatch) -> None:
    calls: Calls = []
    _patch_edit(monkeypatch, calls)
    view = edit_case.edit_own_post(7, 1, _step(calls, "body", BODY))
    assert view == "view"
    assert calls == ["found+owner", "body", "save", "view"]


def test_edit_stops_before_the_body(monkeypatch: pytest.MonkeyPatch) -> None:
    calls: Calls = []
    _patch_edit(monkeypatch, calls)
    gone = _failing(calls, "found+owner")
    monkeypatch.setattr(edit_case, "load_own_post", gone)
    with pytest.raises(NotFoundError):
        edit_case.edit_own_post(7, 1, _step(calls, "body", BODY))
    assert calls == ["found+owner"]


def test_delete_removes_files_after_the_row(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    calls: Calls = []
    store = LocalFileStore(tmp_path)
    name = store.save(b"x")
    own = _step(calls, "found+owner", POST)
    monkeypatch.setattr(delete_case, "load_own_post", own)
    names = _step(calls, "names", [name])
    monkeypatch.setattr(delete_case, "stored_names_of", names)
    monkeypatch.setattr(delete_case, "delete_post", _step(calls, "delete"))
    delete_case.delete_own_post(7, 1, store)
    assert calls == ["found+owner", "names", "delete"]
    assert list(tmp_path.iterdir()) == []


def test_delete_keeps_files_when_the_row_delete_fails(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    calls: Calls = []
    store = LocalFileStore(tmp_path)
    name = store.save(b"x")
    own = _step(calls, "found+owner", POST)
    monkeypatch.setattr(delete_case, "load_own_post", own)
    names = _step(calls, "names", [name])
    monkeypatch.setattr(delete_case, "stored_names_of", names)
    monkeypatch.setattr(delete_case, "delete_post", _failing(calls, "delete"))
    with pytest.raises(NotFoundError):
        delete_case.delete_own_post(7, 1, store)
    assert (tmp_path / name).exists()


def test_post_view_is_404_when_the_post_is_gone(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(view_case, "get_post_view", lambda *_: None)
    with pytest.raises(NotFoundError, match="Post not found"):
        view_case.post_view(7, 1)
