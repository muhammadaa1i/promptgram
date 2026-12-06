"""A member's posts: the member is found before the page is read."""

from types import SimpleNamespace

import pytest

from app.core.errors import NotFoundError
from app.users import member_posts as posts_case
from tests.support.steps import Calls, failing, step


def test_member_found_then_page(monkeypatch: pytest.MonkeyPatch) -> None:
    calls: Calls = []
    member = SimpleNamespace(id=5)
    monkeypatch.setattr(posts_case, "get_member", step(calls, "found", member))
    monkeypatch.setattr(posts_case, "list_posts", step(calls, "page", "p"))
    assert posts_case.member_posts("bob", 1, None) == "p"
    assert calls == ["found", "page"]


def test_missing_member_reads_no_page(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    calls: Calls = []
    monkeypatch.setattr(posts_case, "get_member", failing(calls, "found"))
    monkeypatch.setattr(posts_case, "list_posts", step(calls, "page"))
    with pytest.raises(NotFoundError):
        posts_case.member_posts("bob", 1, None)
    assert calls == ["found"]
