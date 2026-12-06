"""GET /api/health: liveness plus a database check."""

from flask import Blueprint, current_app

from app.health.report import health_report
from app.health.service import database_ok

health_bp = Blueprint("health", __name__)


@health_bp.get("/api/health")
def health() -> tuple[dict[str, str], int]:
    version: str = current_app.config["COMMIT_SHA"]
    body, status = health_report(version, database_ok())
    return body.model_dump(), status
