"""GET /api/health: liveness plus a database check."""

from flask import Blueprint, current_app

from app.health.schemas import HealthBody
from app.health.service import check_database

health_bp = Blueprint("health", __name__)


@health_bp.get("/api/health")
def health() -> tuple[dict[str, str], int]:
    check_database()
    body = HealthBody(commit=current_app.config["COMMIT_SHA"])
    return body.model_dump(), 200
