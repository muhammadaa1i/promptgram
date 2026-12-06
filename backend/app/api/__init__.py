"""HTTP layer: blueprints, guards and the error handler."""

from flask import Flask

from app.api.attachments import attachments_bp
from app.api.auth import auth_bp
from app.api.errors import register_error_handlers
from app.api.health import health_bp
from app.api.media import media_bp
from app.api.posts import posts_bp
from app.api.users import users_bp


def register_api(app: Flask) -> None:
    app.register_blueprint(health_bp)
    app.register_blueprint(auth_bp)
    app.register_blueprint(posts_bp)
    app.register_blueprint(users_bp)
    app.register_blueprint(attachments_bp)
    app.register_blueprint(media_bp)
    register_error_handlers(app)
