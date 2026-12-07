import pytest
from flask import Flask

from tests.support.posts import (
    BASE,
    Member,
    assert_error,
    assert_field,
    post_body,
)


@pytest.fixture
def post_id(alice: Member) -> int:
    return alice.create(description="first description").get_json()["id"]


def _patch(member: Member, post_id: int, body: object):
    return member.send("PATCH", f"{BASE}/{post_id}", body)


def test_author_edits_and_post_is_marked_edited(
    alice: Member, post_id: int
) -> None:
    res = _patch(alice, post_id, {"title": "  New  ", "prompt": "  p\n"})
    assert res.status_code == 200
    post = res.get_json()
    assert (post["title"], post["prompt"]) == ("New", "  p\n")
    assert post["model"] == "gpt-5"
    assert post["edited"] is True
    assert post["updated_at"].endswith("Z")
    assert post["updated_at"] >= post["created_at"]


def test_same_values_do_not_mark_edited(alice: Member, post_id: int) -> None:
    body = post_body(
        title=" Summarize a text ", description="first description"
    )
    res = _patch(alice, post_id, body)
    assert res.status_code == 200
    post = res.get_json()
    assert post["edited"] is False
    assert post["updated_at"] == post["created_at"]


@pytest.mark.parametrize("empty", [None, "", "  "])
def test_empty_description_clear_them(
    alice: Member, post_id: int, empty: str | None
) -> None:
    post = _patch(alice, post_id, {"description": empty}).get_json()
    assert post["description"] is None
    assert post["edited"] is True


@pytest.mark.parametrize("empty", [None, "", "  "])
def test_empty_model_clears_it(
    alice: Member, post_id: int, empty: str | None
) -> None:
    post = _patch(alice, post_id, {"model": empty}).get_json()
    assert (post["model"], post["edited"]) == (None, True)


def test_left_out_model_is_kept(alice: Member, post_id: int) -> None:
    post = _patch(alice, post_id, {"title": "Other"}).get_json()
    assert post["model"] == "gpt-5"


def test_empty_body_is_422(alice: Member, post_id: int) -> None:
    assert_field(_patch(alice, post_id, {}), "body")


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("title", None),
        ("prompt", None),
        ("title", "  "),
        ("title", "a" * 121),
        ("prompt", "a" * 10001),
        ("model", "a" * 61),
        ("description", "a" * 2001),
        ("author_id", 2),
    ],
)
def test_bad_field_is_422(
    alice: Member, post_id: int, field: str, value: object
) -> None:
    assert_field(_patch(alice, post_id, {field: value}), field)


def test_stranger_is_403_even_with_a_bad_body(
    bob: Member, post_id: int
) -> None:
    assert_error(_patch(bob, post_id, {"title": ""}), 403, "forbidden")
    assert_error(_patch(bob, post_id, {"title": "x"}), 403, "forbidden")


def test_unknown_post_is_404_before_owner(bob: Member) -> None:
    assert_error(_patch(bob, 999999, {"title": ""}), 404, "not_found")


def test_logged_out_is_401(app: Flask, post_id: int) -> None:
    client = app.test_client()
    token = client.get("/api/v1/auth/csrf").get_json()["csrf_token"]
    res = client.patch(
        f"{BASE}/{post_id}", json={}, headers={"X-CSRFToken": token}
    )
    assert_error(res, 401, "unauthorized")


def test_no_csrf_is_403_first(alice: Member, post_id: int) -> None:
    res = alice.client.patch(f"{BASE}/{post_id}", json={"title": "x"})
    assert_error(res, 403, "csrf_failed")
