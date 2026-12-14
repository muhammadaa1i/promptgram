import pytest
from flask import Flask

from tests.support.auth import csrf
from tests.support.posts import BASE, Member, assert_error, assert_field
from tests.support.social import comment, new_post

MAX_ID = 2**63 - 1


def test_comment_is_201_with_the_comment(alice: Member, bob: Member) -> None:
    post_id = new_post(alice)
    res = comment(bob, post_id, "  nice prompt  ")
    assert res.status_code == 201
    body = res.get_json()
    assert set(body) == {
        "id",
        "post_id",
        "author",
        "body",
        "created_at",
        "edited_at",
    }
    assert body["post_id"] == post_id
    assert body["author"] == {"id": bob.id, "username": "bob"}
    assert body["body"] == "nice prompt"
    assert body["created_at"].endswith("Z")


def test_body_of_1000_chars_is_kept(alice: Member) -> None:
    res = comment(alice, new_post(alice), "a" * 1000)
    assert res.status_code == 201
    assert len(res.get_json()["body"]) == 1000


def test_1000_chars_after_trim_is_kept(alice: Member) -> None:
    res = comment(alice, new_post(alice), "  " + "a" * 1000 + "\n")
    assert res.status_code == 201


@pytest.mark.parametrize("body", ["", "   \n\t", "a" * 1001, "a\x00b", 5, None])
def test_bad_body_is_422(alice: Member, body: object) -> None:
    assert_field(comment(alice, new_post(alice), body), "body")


def test_missing_body_is_422(alice: Member) -> None:
    res = alice.send("POST", f"{BASE}/{new_post(alice)}/comments", {})
    assert_field(res, "body")


def test_unknown_key_is_422(alice: Member) -> None:
    path = f"{BASE}/{new_post(alice)}/comments"
    res = alice.send("POST", path, {"body": "hi", "post_id": 1})
    assert_field(res, "post_id")


def test_non_object_body_is_422(alice: Member) -> None:
    path = f"{BASE}/{new_post(alice)}/comments"
    assert_field(alice.send("POST", path, ["hi"]), "body")


@pytest.mark.parametrize("post_id", [999999, MAX_ID + 1])
def test_unknown_post_is_404(alice: Member, post_id: int) -> None:
    assert_error(comment(alice, post_id), 404, "not_found")


def test_deleted_post_is_404(alice: Member, bob: Member) -> None:
    post_id = new_post(alice)
    alice.send("DELETE", f"{BASE}/{post_id}")
    assert_error(comment(bob, post_id), 404, "not_found")


def test_unknown_post_is_404_before_the_body(alice: Member) -> None:
    assert_error(comment(alice, 999999, ""), 404, "not_found")


def test_logged_out_is_401(app: Flask, alice: Member) -> None:
    client = app.test_client()
    res = client.post(
        f"{BASE}/{new_post(alice)}/comments",
        json={"body": "hi"},
        headers={"X-CSRFToken": csrf(client)},
    )
    assert_error(res, 401, "unauthorized")


def test_missing_csrf_is_403_before_anything(alice: Member) -> None:
    res = alice.client.post(f"{BASE}/999999/comments", json={"body": ""})
    assert_error(res, 403, "csrf_failed")
