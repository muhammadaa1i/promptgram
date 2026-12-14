"""Bookmark use cases run their checks in the documented order
(docs/architecture.md, "Guard order"); a failing step stops the rest."""

import pytest

from app.bookmarks import bookmark_post as save_case
from app.bookmarks import unbookmark_post as unsave_case
from app.core.errors import NotFoundError
from tests.support.steps import Calls, failing, step


def _patch_save(mp: pytest.MonkeyPatch, calls: Calls) -> None:
    mp.setattr(save_case, "hold_post", step(calls, "found"))
    mp.setattr(save_case, "ensure_not_own", step(calls, "not own"))
    mp.setattr(save_case, "add_bookmark", step(calls, "save"))


def test_bookmark_order(monkeypatch: pytest.MonkeyPatch) -> None:
    calls: Calls = []
    _patch_save(monkeypatch, calls)
    assert save_case.bookmark_post(7, 1) is True
    assert calls == ["found", "not own", "save"]


@pytest.mark.parametrize(
    ("name", "ran"),
    [("hold_post", ["found"]), ("ensure_not_own", ["found", "not own"])],
)
def test_bookmark_stops_at_the_first_failure(
    monkeypatch: pytest.MonkeyPatch, name: str, ran: list[str]
) -> None:
    calls: Calls = []
    _patch_save(monkeypatch, calls)
    monkeypatch.setattr(save_case, name, failing(calls, ran[-1]))
    with pytest.raises(NotFoundError):
        save_case.bookmark_post(7, 1)
    assert calls == ran


def test_unbookmark_finds_the_post_first(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    calls: Calls = []
    monkeypatch.setattr(unsave_case, "hold_post", failing(calls, "found"))
    monkeypatch.setattr(unsave_case, "remove_bookmark", step(calls, "del"))
    with pytest.raises(NotFoundError):
        unsave_case.unbookmark_post(7, 1)
    assert calls == ["found"]
