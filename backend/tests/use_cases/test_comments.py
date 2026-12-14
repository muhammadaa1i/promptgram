"""Comment use cases run their checks in the documented order
(docs/architecture.md, "Guard order"); a failing step stops the rest."""

from types import SimpleNamespace

import pytest

from app.comments import add_post_comment as add_case
from app.comments import delete_own_comment as delete_case
from app.comments import edit_own_comment as edit_case
from app.comments import list_post_comments as list_case
from app.core.errors import NotFoundError
from tests.support.steps import Calls, failing, step

BODY = SimpleNamespace(body="hi")


def _patch_add(mp: pytest.MonkeyPatch, calls: Calls) -> None:
    mp.setattr(add_case, "enforce_comment_limit", step(calls, "limit"))
    mp.setattr(add_case, "hold_post", step(calls, "found"))
    mp.setattr(add_case, "add_comment", step(calls, "save", "row"))
    mp.setattr(add_case, "comment_view", step(calls, "view", "view"))


def _add(calls: Calls) -> object:
    return add_case.add_post_comment(7, 1, step(calls, "body", BODY))


def test_add_order(monkeypatch: pytest.MonkeyPatch) -> None:
    calls: Calls = []
    _patch_add(monkeypatch, calls)
    assert _add(calls) == "view"
    assert calls == ["limit", "found", "body", "save", "view"]


@pytest.mark.parametrize(
    ("name", "ran"),
    [
        ("enforce_comment_limit", ["limit"]),
        ("hold_post", ["limit", "found"]),
    ],
)
def test_add_stops_at_the_first_failure(
    monkeypatch: pytest.MonkeyPatch, name: str, ran: list[str]
) -> None:
    calls: Calls = []
    _patch_add(monkeypatch, calls)
    monkeypatch.setattr(add_case, name, failing(calls, ran[-1]))
    with pytest.raises(NotFoundError):
        _add(calls)
    assert calls == ran


def test_list_finds_the_post_first(monkeypatch: pytest.MonkeyPatch) -> None:
    calls: Calls = []
    monkeypatch.setattr(list_case, "hold_post", step(calls, "found"))
    monkeypatch.setattr(list_case, "list_comments", step(calls, "page", "p"))
    page = list_case.list_post_comments(7, step(calls, "cursor"))
    assert page == "p"
    assert calls == ["found", "cursor", "page"]


def test_delete_order(monkeypatch: pytest.MonkeyPatch) -> None:
    calls: Calls = []
    monkeypatch.setattr(delete_case, "load_own_comment", step(calls, "own"))
    monkeypatch.setattr(delete_case, "delete_comment", step(calls, "delete"))
    delete_case.delete_own_comment(3, 1)
    assert calls == ["own", "delete"]


def test_delete_stops_at_the_owner_check(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    calls: Calls = []
    monkeypatch.setattr(delete_case, "load_own_comment", failing(calls, "own"))
    monkeypatch.setattr(delete_case, "delete_comment", step(calls, "delete"))
    with pytest.raises(NotFoundError):
        delete_case.delete_own_comment(3, 1)
    assert calls == ["own"]


def _patch_edit(mp: pytest.MonkeyPatch, calls: Calls) -> None:
    mp.setattr(edit_case, "enforce_comment_limit", step(calls, "limit"))
    mp.setattr(edit_case, "load_own_comment", step(calls, "own", "row"))
    mp.setattr(edit_case, "update_comment", step(calls, "save"))
    mp.setattr(edit_case, "comment_view", step(calls, "view", "view"))


def _edit(calls: Calls) -> object:
    return edit_case.edit_own_comment(3, 1, step(calls, "body", BODY))


def test_edit_order(monkeypatch: pytest.MonkeyPatch) -> None:
    calls: Calls = []
    _patch_edit(monkeypatch, calls)
    assert _edit(calls) == "view"
    assert calls == ["limit", "own", "body", "save", "view"]


@pytest.mark.parametrize(
    ("name", "ran"),
    [
        ("enforce_comment_limit", ["limit"]),
        ("load_own_comment", ["limit", "own"]),
    ],
)
def test_edit_stops_at_the_first_failure(
    monkeypatch: pytest.MonkeyPatch, name: str, ran: list[str]
) -> None:
    calls: Calls = []
    _patch_edit(monkeypatch, calls)
    monkeypatch.setattr(edit_case, name, failing(calls, ran[-1]))
    with pytest.raises(NotFoundError):
        _edit(calls)
    assert calls == ran
