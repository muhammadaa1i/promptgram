from datetime import UTC, datetime, timedelta
from email.utils import parsedate_to_datetime

import pytest
from flask import Flask
from flask.testing import FlaskClient
from sqlalchemy import select

from app.auth.models import User
from app.core.extensions import db
from tests.support.auth import (
    PASSWORD,
    post,
    register,
    set_cookie_headers,
    user_payload,
)
from tests.support.posts import error_of


def _expires_in(cookie: str) -> timedelta:
    part = next(p for p in cookie.split("; ") if p.startswith("Expires="))
    expires = parsedate_to_datetime(part.removeprefix("Expires="))
    return abs(expires - datetime.now(UTC))


def _error(res, status: int, code: str, field: str) -> None:
    assert res.status_code == status, res.get_json()
    error = error_of(res)
    assert error["code"] == code
    assert list(error["fields"]) == [field]
    text = error["fields"][field]
    assert text[:1].isupper() and text.endswith("."), text
    summary = "Some fields are not valid." if status == 422 else text
    assert error["message"] == summary


@pytest.mark.parametrize("name", ["abc", "a" * 30, "a_B_9", "___"])
def test_username_at_the_limits_is_accepted(
    client: FlaskClient, name: str
) -> None:
    assert register(client, username=name).status_code == 201


@pytest.mark.parametrize(
    "name", ["ab", "a" * 31, "a-b", "a b", "ab@c", "alü", " abc", "abc\n"]
)
def test_bad_username_is_422(client: FlaskClient, name: str) -> None:
    _error(register(client, username=name), 422, "validation_error", "username")


def test_same_username_other_case_is_409(client: FlaskClient) -> None:
    register(client, username="alice")
    res = register(client, username="ALICE", email="other@x.io")
    _error(res, 409, "conflict", "username")
    assert error_of(res) == {
        "code": "conflict",
        "message": "Username is already taken.",
        "fields": {"username": "Username is already taken."},
    }


def test_same_email_other_case_is_409(client: FlaskClient) -> None:
    register(client, email="alice@x.io")
    res = register(client, username="bob", email="Alice@X.IO")
    _error(res, 409, "conflict", "email")


def test_both_taken_reports_username_first(client: FlaskClient) -> None:
    register(client)
    _error(register(client), 409, "conflict", "username")


def test_race_past_the_precheck_is_still_409(
    client: FlaskClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    register(client)
    monkeypatch.setattr("app.auth.register._ensure_free", lambda *_: None)
    _error(register(client, email="new@x.io"), 409, "conflict", "username")
    res = register(client, username="bob")
    _error(res, 409, "conflict", "email")


@pytest.mark.parametrize(
    "email",
    [
        "alice",
        "alice@",
        "@x.io",
        "alice@x",
        "al ice@x.io",
        "a@b@x.io",
        "a" * 247 + "@x.io.uz",
    ],
)
def test_bad_email_is_422(client: FlaskClient, email: str) -> None:
    _error(register(client, email=email), 422, "validation_error", "email")


def test_nul_in_email_is_422_not_500(client: FlaskClient) -> None:
    res = register(client, email="a\x00b@x.io")
    _error(res, 422, "validation_error", "email")


def test_email_of_254_chars_is_accepted(client: FlaskClient) -> None:
    email = "a" * 245 + "@x.io.uzb"
    assert len(email) == 254
    assert register(client, email=email).status_code == 201


def test_email_is_trimmed_and_lower_cased(client: FlaskClient) -> None:
    res = register(client, email="  Bob@X.io ")
    assert res.get_json()["email"] == "bob@x.io"


@pytest.mark.parametrize("length", [8, 128])
def test_password_at_the_limits_is_accepted(
    client: FlaskClient, length: int
) -> None:
    assert register(client, password="p" * length).status_code == 201


@pytest.mark.parametrize("length", [7, 129])
def test_password_outside_the_limits_is_422(
    client: FlaskClient, length: int
) -> None:
    res = register(client, password="p" * length)
    _error(res, 422, "validation_error", "password")


@pytest.mark.parametrize("missing", ["username", "email", "password"])
def test_missing_field_is_422(client: FlaskClient, missing: str) -> None:
    body = user_payload()
    del body[missing]
    _error(post(client, "register", body), 422, "validation_error", missing)


def test_unknown_key_is_422(client: FlaskClient) -> None:
    res = post(client, "register", user_payload(is_admin=True))
    _error(res, 422, "validation_error", "is_admin")


def test_number_instead_of_text_is_422(client: FlaskClient) -> None:
    res = register(client, username=12345)
    _error(res, 422, "validation_error", "username")


@pytest.mark.parametrize("body", [["alice"], "alice", None])
def test_body_that_is_not_an_object_is_422(
    client: FlaskClient, body: object
) -> None:
    _error(post(client, "register", body), 422, "validation_error", "body")


def test_password_is_stored_only_as_scrypt_hash(
    client: FlaskClient, app: Flask
) -> None:
    register(client)
    with app.app_context():
        user = db.session.scalars(select(User)).one()
        assert user.password_hash.startswith("scrypt:")
        assert PASSWORD not in user.password_hash


def test_success_logs_in_with_a_7_day_httponly_cookie(
    client: FlaskClient,
) -> None:
    res = register(client, username="Alice")
    assert res.status_code == 201
    body = res.get_json()
    assert set(body) == {"id", "username", "email", "created_at"}
    assert body["username"] == "Alice"
    assert body["created_at"].endswith("Z")
    cookie = set_cookie_headers(res)[-1]
    assert cookie.startswith("pg_session=")
    assert "HttpOnly" in cookie
    assert "SameSite=Lax" in cookie
    assert _expires_in(cookie) - timedelta(days=7) < timedelta(minutes=1)
    assert "Secure" not in cookie
    me = client.get("/api/v1/auth/me")
    assert me.status_code == 200
    assert me.get_json()["username"] == "Alice"
