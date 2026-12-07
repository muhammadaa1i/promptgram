from flask.testing import FlaskClient

from app import create_app
from tests.conftest import TEST_COMMIT, make_settings

DOWN_URL = "postgresql+psycopg://nobody:none@127.0.0.1:1/down_test"


def test_health_ok_reports_version_and_db(client: FlaskClient) -> None:
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.get_json() == {
        "status": "ok",
        "version": TEST_COMMIT,
        "db": "ok",
    }


def test_health_with_db_down_is_503_degraded() -> None:
    client = create_app(make_settings(DOWN_URL)).test_client()
    res = client.get("/api/health")
    assert res.status_code == 503
    assert res.get_json() == {
        "status": "degraded",
        "version": TEST_COMMIT,
        "db": "error",
    }
