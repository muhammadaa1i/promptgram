"""HTTP layer: blueprints, guards and the error handler."""

from flask import Flask

from app.api.errors import register_error_handlers
from app.api.health import health_bp


def register_api(app: Flask) -> None:
    app.register_blueprint(health_bp)
    register_error_handlers(app)
