import pytest
from flask.testing import FlaskClient

from tests.support.auth import PASSWORD, csrf, login, post, register
from tests.support.posts import error_of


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
    body = res.get_json()
    assert set(body) == {"id", "username", "email", "created_at"}
    assert body["username"] == "Alice"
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
    assert wrong.get_json()["error"]["code"] == "invalid_credentials"
    assert calls == [PASSWORD]


def test_unknown_email_is_401(client: FlaskClient) -> None:
    assert login(client, "nobody@x.io", PASSWORD).status_code == 401


@pytest.mark.parametrize("missing", ["identifier", "password"])
def test_missing_field_is_422(client: FlaskClient, missing: str) -> None:
    body = {"identifier": "alice", "password": PASSWORD}
    del body[missing]
    res = post(client, "login", body)
    assert res.status_code == 422
    assert list(error_of(res)["fields"]) == [missing]


def test_old_login_key_is_422_on_identifier(client: FlaskClient) -> None:
    res = post(client, "login", {"login": "alice", "password": PASSWORD})
    assert res.status_code == 422
    error = error_of(res)
    assert error["code"] == "validation_error"
    assert list(error["fields"]) == ["identifier"]


def test_login_starts_a_new_session(client: FlaskClient) -> None:
    failed = post(client, "login", {"identifier": "x", "password": "y"})
    assert failed.status_code == 401
    before = csrf(client)
    res = post(
        client, "login", {"identifier": "alice", "password": PASSWORD}, before
    )
    assert res.status_code == 200
    after = csrf(client)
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
    assert res.get_json()["error"]["code"] == "validation_error"
    assert list(error_of(res)["fields"]) == ["identifier"]
