"""5 register requests a minute per client IP, every attempt counts
(ADR 0043)."""

from flask import Flask
from flask.testing import FlaskClient

from app import create_app
from tests.conftest import make_settings
from tests.support.auth import post, register
from tests.support.factories import (
    count_register_attempts,
    make_register_attempt,
)

HOME = "127.0.0.1"
OTHER = "10.0.0.2"
LIMIT = 5


def _register_n(client: FlaskClient, n: int) -> list[int]:
    return [
        register(client, username=f"user{i}", email=f"u{i}@x.io").status_code
        for i in range(n)
    ]


def _from(app: Flask, ip: str) -> FlaskClient:
    client = app.test_client()
    client.environ_base["REMOTE_ADDR"] = ip
    return client


def test_5_registers_are_201_and_the_6th_is_429(client: FlaskClient) -> None:
    assert _register_n(client, LIMIT) == [201] * LIMIT
    res = register(client, username="late", email="late@x.io")
    assert res.status_code == 429
    assert res.get_json() == {
        "error": {"code": "rate_limited", "message": "Too many requests"}
    }
    assert 55 <= int(res.headers["Retry-After"]) <= 60


def test_conflicts_and_bad_bodies_count_too(client: FlaskClient) -> None:
    assert register(client).status_code == 201
    taken = [register(client).status_code for _ in range(2)]
    bad = [post(client, "register", {"x": 1}).status_code for _ in range(2)]
    assert taken + bad == [409, 409, 422, 422]
    assert register(client, username="bob", email="b@x.io").status_code == 429


def test_the_429_records_nothing(app: Flask, client: FlaskClient) -> None:
    _register_n(client, LIMIT + 2)
    with app.app_context():
        assert count_register_attempts(HOME) == LIMIT


def test_limit_is_checked_before_the_body(client: FlaskClient) -> None:
    _register_n(client, LIMIT)
    assert post(client, "register", {"bad": 1}).status_code == 429


def test_csrf_is_checked_before_the_limit(client: FlaskClient) -> None:
    _register_n(client, LIMIT)
    res = post(client, "register", {}, token="x")
    assert res.status_code == 403
    assert res.get_json()["error"]["code"] == "csrf_failed"


def test_another_ip_is_not_blocked(app: Flask, client: FlaskClient) -> None:
    _register_n(client, LIMIT)
    other = _from(app, OTHER)
    assert register(other, username="bob", email="b@x.io").status_code == 201


def test_attempts_older_than_a_minute_do_not_count(
    app: Flask, client: FlaskClient
) -> None:
    with app.app_context():
        for _ in range(LIMIT):
            make_register_attempt(HOME, seconds_ago=61)
        make_register_attempt(HOME, seconds_ago=59)
    assert register(client).status_code == 201


def test_a_new_attempt_prunes_expired_ones(
    app: Flask, client: FlaskClient
) -> None:
    with app.app_context():
        make_register_attempt(HOME, seconds_ago=61)
        make_register_attempt(OTHER, seconds_ago=61)
    register(client)
    with app.app_context():
        assert count_register_attempts(HOME) == 1
        assert count_register_attempts(OTHER) == 1


def test_registers_do_not_block_login(client: FlaskClient) -> None:
    _register_n(client, LIMIT)
    res = post(client, "login", {"identifier": "user0", "password": "x"})
    assert res.status_code == 401


def test_a_raised_limit_lets_more_through(database_url: str) -> None:
    app = create_app(make_settings(database_url, register_limit=LIMIT + 2))
    client = app.test_client()
    codes = _register_n(client, LIMIT + 3)
    assert codes == [201] * (LIMIT + 2) + [429]
