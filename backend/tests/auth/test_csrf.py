import pytest
from flask import Flask, g
from flask.testing import FlaskClient
from pydantic import BaseModel

from app import create_app
from app.auth.guards import csrf_required, login_required
from app.core.body import parse_body
from tests.conftest import make_settings
from tests.support.auth import csrf, post, register, user_payload


def test_same_session_gets_the_same_token(client: FlaskClient) -> None:
    assert csrf(client) == csrf(client)


def test_token_is_long_and_random(client: FlaskClient) -> None:
    token = csrf(client)
    assert len(token) >= 40
    other = Flask.test_client
    assert token != csrf(other(client.application))


@pytest.mark.parametrize("path", ["register", "login", "logout"])
@pytest.mark.parametrize("token", ["", "wrong", "ü-not-ascii"])
def test_missing_or_wrong_token_is_403(
    client: FlaskClient, path: str, token: str
) -> None:
    csrf(client)
    res = post(client, path, user_payload(), token=token)
    assert res.status_code == 403
    assert res.get_json()["code"] == "csrf_failed"


def test_header_without_any_session_is_403(client: FlaskClient) -> None:
    res = client.post(
        "/api/v1/auth/logout", headers={"X-CSRF-Token": "anything"}
    )
    assert res.status_code == 403


class _Note(BaseModel):
    text: str


@pytest.fixture
def member_app(database_url: str) -> Flask:
    app = create_app(make_settings(database_url))

    @app.post("/test-only/notes")
    @csrf_required
    @login_required
    def create_note() -> dict[str, str]:
        body = parse_body(_Note)
        return {"text": body.text, "by": g.user.username}

    return app


def test_check_order_csrf_then_login_then_body(member_app: Flask) -> None:
    client = member_app.test_client()
    url = "/test-only/notes"
    no_csrf = client.post(url, json={})
    assert (no_csrf.status_code, no_csrf.get_json()["code"]) == (
        403,
        "csrf_failed",
    )
    anon = client.post(url, json={}, headers={"X-CSRF-Token": csrf(client)})
    assert (anon.status_code, anon.get_json()["code"]) == (401, "unauthorized")
    token = register(client).get_json()["csrf_token"]
    bad = client.post(url, json={}, headers={"X-CSRF-Token": token})
    assert (bad.status_code, bad.get_json()["field"]) == (422, "text")
    ok = client.post(url, json={"text": "hi"}, headers={"X-CSRF-Token": token})
    assert ok.get_json() == {"text": "hi", "by": "alice"}
