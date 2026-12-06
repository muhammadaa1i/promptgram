"""health_report: no database needed."""

from app.health.report import health_report


def test_db_ok_is_200_ok() -> None:
    body, status = health_report("abc1234", db_ok=True)
    assert status == 200
    assert body.model_dump() == {
        "status": "ok",
        "version": "abc1234",
        "db": "ok",
    }


def test_db_down_is_503_degraded() -> None:
    body, status = health_report("abc1234", db_ok=False)
    assert status == 503
    assert body.model_dump() == {
        "status": "degraded",
        "version": "abc1234",
        "db": "error",
    }
