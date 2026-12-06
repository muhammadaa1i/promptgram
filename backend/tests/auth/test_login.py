import pytest
from flask.testing import FlaskClient

from tests.support.auth import PASSWORD, login, post, register


@pytest.fixture(autouse=True)
def alice(client: FlaskClient) -> None:
    register(client, username="Alice", email="alice@x.io")
    client.delete_cookie("pg_session")


@pytest.mark.parametrize(
    "login_as", ["Alice", "alice", "ALICE", "alice@x.io", "ALICE@X.IO"]
)
def test_username_or_email_in_any_case_logs_in(
    client: FlaskClient, login_as: str
) -> None:
    res = login(client, login_as, PASSWORD)
    assert res.status_code == 200
    assert res.get_json()["user"]["username"] == "Alice"
    assert client.get("/api/v1/auth/me").status_code == 200


def test_wrong_password_and_unknown_user_look_the_same(
    client: FlaskClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    calls: list[str] = []
    monkeypatch.setattr(
        "app.auth.authenticate.verify_dummy", lambda pw: calls.append(pw)
    )
    wrong = login(client, "alice", "wrong-password")
    unknown = login(client, "nobody", PASSWORD)
    assert wrong.status_code == unknown.status_code == 401
    assert wrong.get_json() == unknown.get_json()
    assert wrong.get_json()["code"] == "invalid_credentials"
    assert calls == [PASSWORD]


def test_unknown_email_is_401(client: FlaskClient) -> None:
    assert login(client, "nobody@x.io", PASSWORD).status_code == 401


@pytest.mark.parametrize("missing", ["login", "password"])
def test_missing_field_is_422(client: FlaskClient, missing: str) -> None:
    body = {"login": "alice", "password": PASSWORD}
    del body[missing]
    res = post(client, "login", body)
    assert res.status_code == 422
    assert res.get_json()["field"] == missing


def test_login_starts_a_new_session(client: FlaskClient) -> None:
    old_token = post(client, "login", {"login": "x", "password": "y"})
    assert old_token.status_code == 401
    before = client.get("/api/v1/auth/csrf").get_json()["csrf_token"]
    res = post(
        client, "login", {"login": "alice", "password": PASSWORD}, before
    )
    after = res.get_json()["csrf_token"]
    assert after != before
    stale = post(client, "logout", token=before)
    assert stale.status_code == 403
    assert post(client, "logout", token=after).status_code == 204


@pytest.mark.parametrize("login_as", ["a\x00b", "alice\x00@x.io"])
def test_nul_in_login_is_422_not_500(
    client: FlaskClient, login_as: str
) -> None:
    res = login(client, login_as, PASSWORD)
    assert res.status_code == 422
    assert res.get_json()["code"] == "validation_error"
    assert res.get_json()["field"] == "login"
