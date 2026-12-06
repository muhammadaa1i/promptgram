from flask import Flask, abort
from flask.testing import FlaskClient

from app import create_app
from tests.conftest import make_settings


def test_unknown_route_is_404_json(client: FlaskClient) -> None:
    res = client.get("/api/v1/nope")
    assert res.status_code == 404
    assert res.is_json
    assert res.get_json() == {"code": "not_found", "message": "Not found"}


def test_wrong_method_is_405_json(client: FlaskClient) -> None:
    res = client.post("/api/health")
    assert res.status_code == 405
    assert res.get_json()["code"] == "method_not_allowed"


def _app_with_broken_routes(database_url: str) -> Flask:
    app = create_app(make_settings(database_url))

    @app.get("/boom")
    def boom() -> str:
        raise RuntimeError("secret detail")

    @app.get("/teapot")
    def teapot() -> str:
        abort(418)

    return app


def test_unexpected_error_is_500_without_details(database_url: str) -> None:
    res = _app_with_broken_routes(database_url).test_client().get("/boom")
    assert res.status_code == 500
    assert res.get_json() == {
        "code": "internal_error",
        "message": "Something went wrong",
    }
    assert b"secret detail" not in res.data


def test_other_client_error_keeps_status(database_url: str) -> None:
    res = _app_with_broken_routes(database_url).test_client().get("/teapot")
    assert res.status_code == 418
    assert res.get_json()["code"] == "bad_request"
