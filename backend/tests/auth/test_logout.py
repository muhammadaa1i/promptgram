from flask.testing import FlaskClient

from tests.support.auth import csrf, post, register, set_cookie_headers


def test_logout_deletes_the_cookie(client: FlaskClient) -> None:
    token = register(client).get_json()["csrf_token"]
    res = post(client, "logout", token=token)
    assert res.status_code == 204
    cookie = set_cookie_headers(res)[-1]
    assert cookie.startswith("pg_session=;")
    assert "Max-Age=0" in cookie
    assert client.get_cookie("pg_session") is None
    assert client.get("/api/v1/auth/me").status_code == 401


def test_logout_without_login_is_204(client: FlaskClient) -> None:
    assert post(client, "logout", token=csrf(client)).status_code == 204


def test_next_csrf_call_issues_a_fresh_visitor_cookie(
    client: FlaskClient,
) -> None:
    old = register(client).get_json()["csrf_token"]
    post(client, "logout", token=old)
    new = csrf(client)
    assert new != old
    assert client.get_cookie("pg_session") is not None
