"""Helpers that drive the auth API like the React client does."""

from typing import Any

from flask.testing import FlaskClient
from werkzeug.test import TestResponse

PASSWORD = "correct-horse-1"
CSRF_HEADER = "X-CSRFToken"


def user_payload(**overrides: Any) -> dict[str, Any]:
    body = {"username": "alice", "email": "alice@x.io", "password": PASSWORD}
    body.update(overrides)
    return body


def csrf(client: FlaskClient) -> str:
    return client.get("/api/v1/auth/csrf").get_json()["csrf_token"]


def post(
    client: FlaskClient, path: str, body: Any = None, token: str | None = None
) -> TestResponse:
    headers = {CSRF_HEADER: token if token is not None else csrf(client)}
    return client.post(f"/api/v1/auth/{path}", json=body, headers=headers)


def register(client: FlaskClient, **overrides: Any) -> TestResponse:
    return post(client, "register", user_payload(**overrides))


def login(client: FlaskClient, login_as: str, password: str) -> TestResponse:
    return post(client, "login", {"identifier": login_as, "password": password})


def set_cookie_headers(res: TestResponse) -> list[str]:
    return res.headers.getlist("Set-Cookie")
