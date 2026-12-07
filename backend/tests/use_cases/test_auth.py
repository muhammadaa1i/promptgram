"""Register and login run their steps in order; login checks the
limit before it reads the body."""

from types import SimpleNamespace

import pytest

from app.auth import log_in as login_case
from app.auth import register_member as register_case
from app.core.errors import NotFoundError
from tests.support.steps import Calls, failing, step

BODY = SimpleNamespace(username="a", email="e", password="p", identifier="a")


def test_register_order(monkeypatch: pytest.MonkeyPatch) -> None:
    calls: Calls = []
    monkeypatch.setattr(register_case, "register_user", step(calls, "save"))
    monkeypatch.setattr(register_case, "sign_in", step(calls, "in", "out"))
    out = register_case.register_member(step(calls, "body", BODY))
    assert out == "out"
    assert calls == ["body", "save", "in"]


def _patch_login(mp: pytest.MonkeyPatch, calls: Calls) -> None:
    mp.setattr(login_case, "enforce_login_limit", step(calls, "limit"))
    mp.setattr(login_case, "authenticate_counted", step(calls, "check"))
    mp.setattr(login_case, "sign_in", step(calls, "in", "out"))


def test_login_order(monkeypatch: pytest.MonkeyPatch) -> None:
    calls: Calls = []
    _patch_login(monkeypatch, calls)
    out = login_case.log_in("1.2.3.4", step(calls, "body", BODY))
    assert out == "out"
    assert calls == ["limit", "body", "check", "in"]


def test_login_stops_at_the_limit(monkeypatch: pytest.MonkeyPatch) -> None:
    calls: Calls = []
    _patch_login(monkeypatch, calls)
    monkeypatch.setattr(
        login_case, "enforce_login_limit", failing(calls, "limit")
    )
    with pytest.raises(NotFoundError):
        login_case.log_in("1.2.3.4", step(calls, "body", BODY))
    assert calls == ["limit"]
