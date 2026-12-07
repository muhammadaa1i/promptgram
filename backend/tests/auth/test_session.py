import time

from flask import Flask
from flask.testing import FlaskClient
from sqlalchemy import delete

from app import create_app
from app.auth.models import User
from app.core.extensions import db
from tests.conftest import make_settings
from tests.support.auth import register, set_cookie_headers

SEVEN_DAYS = 7 * 24 * 3600


def _me(client: FlaskClient):
    return client.get("/api/v1/auth/me")


def test_no_cookie_is_401(client: FlaskClient) -> None:
    res = _me(client)
    assert res.status_code == 401
    assert res.get_json()["error"]["code"] == "unauthorized"


def test_tampered_cookie_is_401(client: FlaskClient) -> None:
    register(client)
    value = client.get_cookie("pg_session").value
    client.set_cookie("pg_session", value[:-2] + "xx")
    assert _me(client).status_code == 401


def _age_session(client: FlaskClient, seconds: int) -> None:
    with client.session_transaction() as session:
        session["iat"] = int(time.time()) - seconds


def test_session_older_than_7_days_is_401(client: FlaskClient) -> None:
    register(client)
    _age_session(client, SEVEN_DAYS + 1)
    res = _me(client)
    assert res.status_code == 401
    assert client.get_cookie("pg_session") is None


def test_session_just_under_7_days_still_works(client: FlaskClient) -> None:
    register(client)
    _age_session(client, SEVEN_DAYS - 3600)
    assert _me(client).status_code == 200


def test_deleted_user_is_401_and_cookie_cleared(
    client: FlaskClient, app: Flask
) -> None:
    register(client)
    with app.app_context():
        db.session.execute(delete(User))
        db.session.commit()
    res = _me(client)
    assert res.status_code == 401
    assert any("Max-Age=0" in c for c in set_cookie_headers(res))


def test_cookie_secure_setting_adds_secure(database_url: str) -> None:
    settings = make_settings(database_url, cookie_secure=True)
    client = create_app(settings).test_client()
    res = client.get("/api/v1/auth/csrf")
    assert "Secure" in set_cookie_headers(res)[-1]
