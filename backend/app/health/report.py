"""The health answer and its status code from one database check."""

from app.health.schemas import HealthBody


def health_report(version: str, db_ok: bool) -> tuple[HealthBody, int]:
    if db_ok:
        return HealthBody(status="ok", version=version, db="ok"), 200
    return HealthBody(status="degraded", version=version, db="error"), 503
