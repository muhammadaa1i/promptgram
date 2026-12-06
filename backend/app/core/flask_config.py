"""Settings -> the Flask config keys the app and its extensions read."""

from datetime import timedelta
from typing import Any

from app.core.settings import Settings

SESSION_LIFETIME = timedelta(days=7)
SESSION_COOKIE = "pg_session"
# One 5 MB file plus room for the multipart framing.
MAX_UPLOAD_BODY = 5 * 1024 * 1024 + 64 * 1024


def flask_config(settings: Settings) -> dict[str, Any]:
    return {
        "SECRET_KEY": settings.secret_key,
        "SQLALCHEMY_DATABASE_URI": settings.database_url,
        "SQLALCHEMY_ENGINE_OPTIONS": {
            "pool_pre_ping": True,
            "connect_args": {"connect_timeout": 3},
        },
        "COMMIT_SHA": settings.commit_sha,
        "UPLOAD_DIR": settings.upload_dir,
        "MAX_CONTENT_LENGTH": MAX_UPLOAD_BODY,
        **_session_config(settings),
    }


def _session_config(settings: Settings) -> dict[str, Any]:
    return {
        "SESSION_COOKIE_NAME": SESSION_COOKIE,
        "SESSION_COOKIE_HTTPONLY": True,
        "SESSION_COOKIE_SAMESITE": "Lax",
        "SESSION_COOKIE_SECURE": settings.cookie_secure,
        "PERMANENT_SESSION_LIFETIME": SESSION_LIFETIME,
        "SESSION_REFRESH_EACH_REQUEST": False,
    }
