"""PromptGram API: the Flask app factory."""

from flask import Flask
from werkzeug.middleware.proxy_fix import ProxyFix

from app.core.env_settings import load_settings
from app.core.extensions import db, migrate
from app.core.flask_config import flask_config
from app.core.logging_setup import set_log_level
from app.core.settings import Settings
from app.core.storage import install_file_store
from app.routes import register_api


def create_app(settings: Settings | None = None) -> Flask:
    """Build the app from `settings`, or from the environment."""
    settings = settings or load_settings()
    app = Flask(__name__)
    set_log_level(app, settings.log_level)
    app.config.update(flask_config(settings))
    db.init_app(app)
    install_file_store(app)
    migrate.init_app(app, db, directory=settings.migrations_dir)
    register_api(app)
    if settings.proxy_hops:
        app.wsgi_app = ProxyFix(app.wsgi_app, x_for=settings.proxy_hops)
    return app
