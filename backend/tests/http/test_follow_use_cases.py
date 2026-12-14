"""Follow use cases: found, then not yourself, then the write."""

from types import SimpleNamespace

import pytest

from app.core.errors import BodyError, NotFoundError
from app.http.follows import follow_member as follow_case
from app.http.follows import unfollow_member as unfollow_case
from tests.support.steps import Calls, failing, step

BOB = SimpleNamespace(id=2)


def _patch(mp: pytest.MonkeyPatch, case: object, calls: Calls) -> None:
    mp.setattr(case, "get_member", step(calls, "found", BOB))
    mp.setattr(case, "follow_state", step(calls, "state", "s"))


def test_follow_order(monkeypatch: pytest.MonkeyPatch) -> None:
    calls: Calls = []
    _patch(monkeypatch, follow_case, calls)
    monkeypatch.setattr(follow_case, "add_follow", step(calls, "save"))
    assert follow_case.follow_member("bob", 1) == "s"
    assert calls == ["found", "save", "state"]


def test_unfollow_order(monkeypatch: pytest.MonkeyPatch) -> None:
    calls: Calls = []
    _patch(monkeypatch, unfollow_case, calls)
    monkeypatch.setattr(unfollow_case, "remove_follow", step(calls, "save"))
    assert unfollow_case.unfollow_member("bob", 1) == "s"
    assert calls == ["found", "save", "state"]


@pytest.mark.parametrize("case", [follow_case, unfollow_case])
def test_missing_member_stops_everything(
    monkeypatch: pytest.MonkeyPatch, case: object
) -> None:
    calls: Calls = []
    _patch(monkeypatch, case, calls)
    monkeypatch.setattr(case, "get_member", failing(calls, "found"))
    run = getattr(case, "follow_member", None) or case.unfollow_member
    with pytest.raises(NotFoundError):
        run("nobody", 1)
    assert calls == ["found"]


@pytest.mark.parametrize("case", [follow_case, unfollow_case])
def test_self_stops_before_the_write(
    monkeypatch: pytest.MonkeyPatch, case: object
) -> None:
    calls: Calls = []
    _patch(monkeypatch, case, calls)
    run = getattr(case, "follow_member", None) or case.unfollow_member
    with pytest.raises(BodyError):
        run("bob", BOB.id)
    assert calls == ["found"]
