"""10 failed logins a minute per client IP (ADR 0041, 0043)."""

import pytest
from flask import Flask
from flask.testing import FlaskClient

from app import create_app
from tests.conftest import make_settings
from tests.support.auth import PASSWORD, login, post, register
from tests.support.factories import count_failures, make_failure

HOME = "127.0.0.1"
OTHER = "10.0.0.2"
LIMIT = 10


@pytest.fixture(autouse=True)
def alice(client: FlaskClient) -> None:
    register(client, username="Alice", email="alice@x.io")
    client.delete_cookie("pg_session")


def _fail(client: FlaskClient, times: int) -> list[int]:
    return [
        login(client, "alice", "wrong-pass").status_code for _ in range(times)
    ]


def _from(app: Flask, ip: str) -> FlaskClient:
    client = app.test_client()
    client.environ_base["REMOTE_ADDR"] = ip
    return client


def test_10_failures_are_401_and_the_11th_is_429(client: FlaskClient) -> None:
    assert _fail(client, LIMIT) == [401] * LIMIT
    res = login(client, "alice", "wrong-pass")
    assert res.status_code == 429
    assert res.get_json() == {
        "error": {"code": "rate_limited", "message": "Too many requests"}
    }
    assert 55 <= int(res.headers["Retry-After"]) <= 60


def test_the_right_password_is_429_while_blocked(client: FlaskClient) -> None:
    _fail(client, LIMIT)
    assert login(client, "alice", PASSWORD).status_code == 429


def test_unknown_user_counts_as_a_failure(client: FlaskClient) -> None:
    codes = [login(client, "nobody", "x").status_code for _ in range(11)]
    assert codes == [401] * LIMIT + [429]


def test_success_does_not_count(app: Flask, client: FlaskClient) -> None:
    for _ in range(LIMIT + 1):
        assert login(client, "alice", PASSWORD).status_code == 200
    with app.app_context():
        assert count_failures(HOME) == 0


def test_success_does_not_clear_failures(client: FlaskClient) -> None:
    _fail(client, LIMIT - 1)
    assert login(client, "alice", PASSWORD).status_code == 200
    assert _fail(client, 2) == [401, 429]


def test_another_ip_is_not_blocked(app: Flask, client: FlaskClient) -> None:
    _fail(client, LIMIT)
    assert login(_from(app, OTHER), "alice", PASSWORD).status_code == 200


def test_failures_older_than_a_minute_do_not_count(
    app: Flask, client: FlaskClient
) -> None:
    with app.app_context():
        for _ in range(LIMIT):
            make_failure(HOME, seconds_ago=61)
        make_failure(HOME, seconds_ago=59)
    assert login(client, "alice", PASSWORD).status_code == 200


def test_a_new_failure_prunes_expired_ones(
    app: Flask, client: FlaskClient
) -> None:
    with app.app_context():
        make_failure(HOME, seconds_ago=61)
        make_failure(OTHER, seconds_ago=61)
    _fail(client, 1)
    with app.app_context():
        assert count_failures(HOME) == 1
        assert count_failures(OTHER) == 1


def test_429_and_bad_body_record_no_failure(
    app: Flask, client: FlaskClient
) -> None:
    _fail(client, LIMIT)
    login(client, "alice", "wrong-pass")
    with app.app_context():
        assert count_failures(HOME) == LIMIT
    other = _from(app, OTHER)
    assert post(other, "login", {"identifier": "alice"}).status_code == 422
    with app.app_context():
        assert count_failures(OTHER) == 0


def test_csrf_is_checked_before_the_limit(client: FlaskClient) -> None:
    _fail(client, LIMIT)
    res = post(client, "login", {"identifier": "a", "password": "b"}, token="x")
    assert res.status_code == 403
    assert res.get_json()["error"]["code"] == "csrf_failed"


def test_limit_is_checked_before_the_body(client: FlaskClient) -> None:
    _fail(client, LIMIT)
    assert post(client, "login", {"bad": 1}).status_code == 429


def test_login_failures_do_not_block_register(client: FlaskClient) -> None:
    _fail(client, LIMIT)
    res = register(client, username="Bob", email="bob@x.io")
    assert res.status_code == 201


def test_missing_peer_address_shares_one_bucket(
    app: Flask, client: FlaskClient
) -> None:
    _fail(_from(app, ""), 1)
    with app.app_context():
        assert count_failures("::") == 1


def _xff(client: FlaskClient, forwarded: str) -> int:
    client.environ_base["HTTP_X_FORWARDED_FOR"] = forwarded
    return login(client, "alice", "wrong-pass").status_code


def test_forwarded_for_is_ignored_without_proxy_hops(
    client: FlaskClient,
) -> None:
    codes = [_xff(client, f"9.9.9.{n}") for n in range(LIMIT + 1)]
    assert codes == [401] * LIMIT + [429]


def test_proxy_hops_1_uses_the_address_nginx_saw(database_url: str) -> None:
    app = create_app(make_settings(database_url, proxy_hops=1))
    client = app.test_client()
    spoofed = [_xff(client, f"6.6.6.{n}, 1.2.3.4") for n in range(11)]
    assert spoofed == [401] * LIMIT + [429]
    assert _xff(client, "5.6.7.8") == 401
    with app.app_context():
        assert count_failures("1.2.3.4") == LIMIT
        assert count_failures("5.6.7.8") == 1


@pytest.mark.parametrize(
    "bad", ["not-an-ip", "1.2.3.4:8080", "1.2.3", "fe80::1%eth0"]
)
def test_proxy_hops_1_malformed_forwarded_for_is_not_a_500(
    database_url: str, bad: str
) -> None:
    app = create_app(make_settings(database_url, proxy_hops=1))
    client = app.test_client()
    codes = [_xff(client, bad) for _ in range(LIMIT + 1)]
    assert codes == [401] * LIMIT + [429]
