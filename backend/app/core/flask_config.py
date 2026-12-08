"""Settings -> the Flask config keys the app and its extensions read."""

from datetime import timedelta
from typing import Any

from app.core.settings import Settings

SESSION_LIFETIME = timedelta(days=7)
SESSION_COOKIE = "pg_session"
MIB = 1024 * 1024
# Room for the multipart framing around the one file.
MULTIPART_ROOM = 64 * 1024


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
        "REGISTER_LIMIT": settings.register_limit,
        **_upload_config(settings),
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


def _upload_config(settings: Settings) -> dict[str, Any]:
    file_bytes = settings.max_upload_mb * MIB
    return {
        "MAX_UPLOAD_BYTES": file_bytes,
        "MAX_CONTENT_LENGTH": file_bytes + MULTIPART_ROOM,
    }
