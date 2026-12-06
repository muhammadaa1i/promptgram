"""PromptGram API: the Flask app factory."""

from flask import Flask
from werkzeug.middleware.proxy_fix import ProxyFix

from app.core.config import Settings, load_settings
from app.core.extensions import db, migrate
from app.core.storage import install_file_store
from app.routes import register_api


def create_app(settings: Settings | None = None) -> Flask:
    """Build the app from `settings`, or from the environment."""
    settings = settings or load_settings()
    app = Flask(__name__)
    app.config.update(settings.flask_config())
    db.init_app(app)
    install_file_store(app)
    migrate.init_app(app, db, directory=settings.migrations_dir)
    register_api(app)
    if settings.proxy_hops:
        app.wsgi_app = ProxyFix(app.wsgi_app, x_for=settings.proxy_hops)
    return app
