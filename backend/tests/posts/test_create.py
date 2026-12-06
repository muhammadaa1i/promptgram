import pytest
from flask import Flask

from tests.support.posts import BASE, Member, assert_error, assert_field

POST_KEYS = {
    "id",
    "author",
    "title",
    "prompt",
    "model",
    "notes",
    "created_at",
    "edited_at",
    "like_count",
    "comment_count",
    "liked_by_me",
    "attachments",
}


def test_created_post_has_the_full_shape(alice: Member) -> None:
    res = alice.create()
    assert res.status_code == 201, res.get_json()
    post = res.get_json()
    assert set(post) == POST_KEYS
    assert post["author"] == {"username": "alice"}
    assert post["like_count"] == post["comment_count"] == 0
    assert post["liked_by_me"] is False
    assert post["attachments"] == []
    assert post["edited_at"] is None
    assert post["created_at"].endswith("Z")


def test_prompt_and_notes_are_stored_exactly(alice: Member) -> None:
    prompt, notes = "  def f():\n      pass\n\n", "\n  step 1\n"
    post = alice.create(prompt=prompt, notes=notes).get_json()
    assert (post["prompt"], post["notes"]) == (prompt, notes)
    again = alice.get(f"{BASE}/{post['id']}").get_json()
    assert (again["prompt"], again["notes"]) == (prompt, notes)


def test_title_and_model_are_trimmed(alice: Member) -> None:
    post = alice.create(title="  Hi  ", model=" gpt-5\n").get_json()
    assert (post["title"], post["model"]) == ("Hi", "gpt-5")


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("title", "a"),
        ("title", "a" * 120),
        ("title", " " + "a" * 120 + " "),
        ("title", "😀" * 120),
        ("prompt", "a"),
        ("prompt", "a" * 10000),
        ("prompt", "\n  " + "a" * 10000 + "\n"),
        ("model", "a"),
        ("model", "a" * 60),
        ("notes", "a" * 2000),
        ("notes", "  " + "a" * 2000 + "  "),
    ],
)
def test_values_at_the_limits_are_accepted(
    alice: Member, field: str, value: str
) -> None:
    assert alice.create(**{field: value}).status_code == 201


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("title", ""),
        ("title", "   "),
        ("title", "a" * 121),
        ("prompt", ""),
        ("prompt", " \n\t "),
        ("prompt", "a" * 10001),
        ("model", ""),
        ("model", "a" * 61),
        ("notes", "a" * 2001),
        ("title", 5),
        ("prompt", ["a"]),
        ("notes", 1),
        ("title", None),
        ("model", None),
        ("title", "a\x00b"),
        ("prompt", "a\x00"),
        ("notes", "\x00"),
    ],
)
def test_bad_values_are_422(alice: Member, field: str, value: object) -> None:
    assert_field(alice.create(**{field: value}), field)


@pytest.mark.parametrize("notes", ["", "   \n", None])
def test_empty_notes_become_null(alice: Member, notes: str | None) -> None:
    assert alice.create(notes=notes).get_json()["notes"] is None


def test_notes_may_be_left_out(alice: Member) -> None:
    body = {"title": "t", "prompt": "p", "model": "m"}
    res = alice.send("POST", BASE, body)
    assert res.status_code == 201
    assert res.get_json()["notes"] is None


@pytest.mark.parametrize("missing", ["title", "prompt", "model"])
def test_missing_required_field_is_422(alice: Member, missing: str) -> None:
    body = {"title": "t", "prompt": "p", "model": "m"}
    del body[missing]
    assert_field(alice.send("POST", BASE, body), missing)


def test_unknown_key_is_422(alice: Member) -> None:
    assert_field(alice.create(author_id=2), "author_id")


def test_body_that_is_not_an_object_is_422(alice: Member) -> None:
    assert_field(alice.send("POST", BASE, ["x"]), "body")


def test_logged_out_is_401_and_csrf_comes_first(app: Flask) -> None:
    client = app.test_client()
    assert_error(client.post(BASE, json={}), 403, "csrf_failed")
    token = client.get("/api/v1/auth/csrf").get_json()["csrf_token"]
    res = client.post(BASE, json={}, headers={"X-CSRF-Token": token})
    assert_error(res, 401, "unauthorized")


def test_email_is_never_in_a_post(alice: Member) -> None:
    assert "alice@x.io" not in alice.create().get_data(as_text=True)
