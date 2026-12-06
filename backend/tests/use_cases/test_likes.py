"""Like and unlike: the post is found before the write."""

from collections.abc import Callable
from types import ModuleType

import pytest

from app.core.errors import NotFoundError
from app.likes import like_post as like_case
from app.likes import unlike_post as unlike_case
from tests.support.steps import Calls, failing, step

Case = tuple[ModuleType, Callable[[int, int], object], str]
CASES: list[Case] = [
    (like_case, like_case.like_post, "add_like"),
    (unlike_case, unlike_case.unlike_post, "remove_like"),
]


def _patch(mp: pytest.MonkeyPatch, case: Case, calls: Calls) -> None:
    module, _, write = case
    mp.setattr(module, "hold_post", step(calls, "found"))
    mp.setattr(module, write, step(calls, "write"))
    mp.setattr(module, "like_state", step(calls, "state", "s"))


@pytest.mark.parametrize("case", CASES)
def test_found_then_write_then_state(
    monkeypatch: pytest.MonkeyPatch, case: Case
) -> None:
    calls: Calls = []
    _patch(monkeypatch, case, calls)
    assert case[1](7, 1) == "s"
    assert calls == ["found", "write", "state"]


@pytest.mark.parametrize("case", CASES)
def test_missing_post_writes_nothing(
    monkeypatch: pytest.MonkeyPatch, case: Case
) -> None:
    calls: Calls = []
    _patch(monkeypatch, case, calls)
    monkeypatch.setattr(case[0], "hold_post", failing(calls, "found"))
    with pytest.raises(NotFoundError):
        case[1](7, 1)
    assert calls == ["found"]
