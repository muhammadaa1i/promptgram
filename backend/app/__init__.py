"""PromptGram API: the Flask app factory."""

from flask import Flask

from app.api import register_api
from app.config import Settings, load_settings
from app.extensions import db, migrate


def create_app(settings: Settings | None = None) -> Flask:
    """Build the app from `settings`, or from the environment."""
    settings = settings or load_settings()
    app = Flask(__name__)
    app.config.update(settings.flask_config())
    db.init_app(app)
    migrate.init_app(app, db, directory=settings.migrations_dir)
    register_api(app)
    return app
