"""Register and login run their steps in order; both check the limit
before they read the body."""

from types import SimpleNamespace

import pytest

from app.auth import log_in as login_case
from app.auth import register_member as register_case
from app.core.errors import NotFoundError
from tests.support.steps import Calls, failing, step

BODY = SimpleNamespace(username="a", email="e", password="p", identifier="a")


def _patch_register(mp: pytest.MonkeyPatch, calls: Calls) -> None:
    mp.setattr(register_case, "count_register_attempt", step(calls, "limit"))
    mp.setattr(register_case, "register_user", step(calls, "save"))
    mp.setattr(register_case, "sign_in", step(calls, "in", "out"))


def test_register_order(monkeypatch: pytest.MonkeyPatch) -> None:
    calls: Calls = []
    _patch_register(monkeypatch, calls)
    out = register_case.register_member("1.2.3.4", step(calls, "body", BODY))
    assert out == "out"
    assert calls == ["limit", "body", "save", "in"]


def test_register_stops_at_the_limit(monkeypatch: pytest.MonkeyPatch) -> None:
    calls: Calls = []
    _patch_register(monkeypatch, calls)
    monkeypatch.setattr(
        register_case, "count_register_attempt", failing(calls, "limit")
    )
    with pytest.raises(NotFoundError):
        register_case.register_member("1.2.3.4", step(calls, "body", BODY))
    assert calls == ["limit"]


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
