from flask import Flask

from tests.support.posts import BASE, Member, assert_error


def test_member_sees_any_post(alice: Member, bob: Member) -> None:
    post_id = alice.create().get_json()["id"]
    res = bob.get(f"{BASE}/{post_id}")
    assert res.status_code == 200
    assert res.get_json()["author"] == {"id": alice.id, "username": "alice"}


def test_unknown_id_is_404(alice: Member) -> None:
    assert_error(alice.get(f"{BASE}/999999"), 404, "not_found")


def test_id_above_bigint_is_404(alice: Member) -> None:
    assert_error(alice.get(f"{BASE}/9223372036854775808"), 404, "not_found")


def test_non_number_id_is_404(alice: Member) -> None:
    assert_error(alice.get(f"{BASE}/abc"), 404, "not_found")


def test_logged_out_is_401_even_for_unknown_ids(app: Flask) -> None:
    res = app.test_client().get(f"{BASE}/999999")
    assert_error(res, 401, "unauthorized")
