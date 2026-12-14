import pytest
from flask import Flask

from tests.support.posts import BASE, Member, assert_error, assert_field

POST_KEYS = {
    "id",
    "author",
    "title",
    "prompt",
    "model",
    "description",
    "edited",
    "created_at",
    "updated_at",
    "like_count",
    "comment_count",
    "liked_by_me",
    "bookmarked_by_me",
    "attachments",
}


def test_created_post_has_the_full_shape(alice: Member) -> None:
    res = alice.create()
    assert res.status_code == 201, res.get_json()
    post = res.get_json()
    assert set(post) == POST_KEYS
    assert post["author"] == {"id": alice.id, "username": "alice"}
    assert post["like_count"] == post["comment_count"] == 0
    assert post["liked_by_me"] is False
    assert post["bookmarked_by_me"] is False
    assert post["attachments"] == []
    assert post["edited"] is False
    assert post["created_at"].endswith("Z")
    assert post["updated_at"] == post["created_at"]


def test_prompt_and_description_are_stored_exactly(alice: Member) -> None:
    prompt, description = "  def f():\n      pass\n\n", "\n  step 1\n"
    post = alice.create(prompt=prompt, description=description).get_json()
    assert (post["prompt"], post["description"]) == (prompt, description)
    again = alice.get(f"{BASE}/{post['id']}").get_json()
    assert (again["prompt"], again["description"]) == (prompt, description)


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
        ("description", "a" * 2000),
        ("description", "  " + "a" * 2000 + "  "),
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
        ("model", "a" * 61),
        ("description", "a" * 2001),
        ("title", 5),
        ("prompt", ["a"]),
        ("description", 1),
        ("title", None),
        ("title", "a\x00b"),
        ("prompt", "a\x00"),
        ("description", "\x00"),
    ],
)
def test_bad_values_are_422(alice: Member, field: str, value: object) -> None:
    assert_field(alice.create(**{field: value}), field)


@pytest.mark.parametrize("description", ["", "   \n", None])
def test_empty_description_become_null(
    alice: Member, description: str | None
) -> None:
    assert (
        alice.create(description=description).get_json()["description"] is None
    )


def test_description_and_model_may_be_left_out(alice: Member) -> None:
    res = alice.send("POST", BASE, {"title": "t", "prompt": "p"})
    assert res.status_code == 201
    post = res.get_json()
    assert (post["description"], post["model"]) == (None, None)


@pytest.mark.parametrize("model", ["", "   \n", None])
def test_empty_model_becomes_null(alice: Member, model: str | None) -> None:
    assert alice.create(model=model).get_json()["model"] is None


@pytest.mark.parametrize("missing", ["title", "prompt"])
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
    res = client.post(BASE, json={}, headers={"X-CSRFToken": token})
    assert_error(res, 401, "unauthorized")


def test_email_is_never_in_a_post(alice: Member) -> None:
    assert "alice@x.io" not in alice.create().get_data(as_text=True)
