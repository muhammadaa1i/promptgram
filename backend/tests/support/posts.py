"""Helpers that call the posts API as a logged-in member."""

from typing import Any

from flask.testing import FlaskClient
from werkzeug.test import TestResponse

from tests.support.auth import register

BASE = "/api/v1/posts"


class Member:
    """A test client logged in as one registered member."""

    def __init__(self, client: FlaskClient, username: str) -> None:
        self.client = client
        res = register(client, username=username, email=f"{username}@x.io")
        self.id: int = res.get_json()["user"]["id"]
        self.token: str = res.get_json()["csrf_token"]

    def send(self, method: str, path: str, body: Any = None) -> TestResponse:
        headers = {"X-CSRF-Token": self.token}
        return self.client.open(path, method=method, json=body, headers=headers)

    def create(self, **overrides: Any) -> TestResponse:
        return self.send("POST", BASE, post_body(**overrides))

    def get(self, path: str) -> TestResponse:
        return self.client.get(path)


def post_body(**overrides: Any) -> dict[str, Any]:
    body: dict[str, Any] = {
        "title": "Summarize a text",
        "prompt": "    Keep this indent\n",
        "model": "gpt-5",
        "notes": None,
    }
    body.update(overrides)
    return body


def assert_error(res: TestResponse, status: int, code: str) -> None:
    assert res.status_code == status, res.get_json()
    assert res.get_json()["code"] == code


def assert_field(res: TestResponse, field: str) -> None:
    assert_error(res, 422, "validation_error")
    assert res.get_json()["field"] == field
