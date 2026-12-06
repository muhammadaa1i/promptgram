"""Settings read once from the environment."""

import os
from dataclasses import dataclass
from datetime import timedelta
from pathlib import Path
from typing import Any

MIN_SECRET_LENGTH = 32
PLACEHOLDER_MARK = "change-me"
SESSION_LIFETIME = timedelta(days=7)
SESSION_COOKIE = "pg_session"
TRUE_WORDS = {"1", "true", "yes"}
UPLOAD_DIR = "/data/uploads"
# One 5 MB file plus room for the multipart framing.
MAX_UPLOAD_BODY = 5 * 1024 * 1024 + 64 * 1024
MAX_PROXY_HOPS = 3
MIGRATIONS_DIR = str(Path(__file__).resolve().parent.parent / "migrations")


class ConfigError(RuntimeError):
    """A required setting is missing or unsafe."""


@dataclass(frozen=True)
class Settings:
    database_url: str
    secret_key: str
    commit_sha: str = "unknown"
    cookie_secure: bool = False
    upload_dir: str = UPLOAD_DIR
    migrations_dir: str = MIGRATIONS_DIR
    # Proxies in front that set X-Forwarded-For; 0 = trust none.
    proxy_hops: int = 0

    def __post_init__(self) -> None:
        if not self.database_url:
            raise ConfigError("DATABASE_URL is required")
        if len(self.secret_key) < MIN_SECRET_LENGTH:
            raise ConfigError(
                f"SECRET_KEY must be at least {MIN_SECRET_LENGTH} chars"
            )
        if PLACEHOLDER_MARK in self.secret_key:
            raise ConfigError("SECRET_KEY is the .env.example placeholder")
        if not 0 <= self.proxy_hops <= MAX_PROXY_HOPS:
            raise ConfigError(f"PROXY_HOPS must be 0-{MAX_PROXY_HOPS}")

    def flask_config(self) -> dict[str, Any]:
        return {
            "SECRET_KEY": self.secret_key,
            "SQLALCHEMY_DATABASE_URI": self.database_url,
            "SQLALCHEMY_ENGINE_OPTIONS": {
                "pool_pre_ping": True,
                "connect_args": {"connect_timeout": 3},
            },
            "COMMIT_SHA": self.commit_sha,
            "UPLOAD_DIR": self.upload_dir,
            "MAX_CONTENT_LENGTH": MAX_UPLOAD_BODY,
            **self._session_config(),
        }

    def _session_config(self) -> dict[str, Any]:
        return {
            "SESSION_COOKIE_NAME": SESSION_COOKIE,
            "SESSION_COOKIE_HTTPONLY": True,
            "SESSION_COOKIE_SAMESITE": "Lax",
            "SESSION_COOKIE_SECURE": self.cookie_secure,
            "PERMANENT_SESSION_LIFETIME": SESSION_LIFETIME,
            "SESSION_REFRESH_EACH_REQUEST": False,
        }


def load_settings() -> Settings:
    """Read settings from env; raises ConfigError when one is missing."""
    return Settings(
        database_url=os.environ.get("DATABASE_URL", ""),
        secret_key=os.environ.get("SECRET_KEY", ""),
        commit_sha=os.environ.get("COMMIT_SHA") or "unknown",
        cookie_secure=_flag(os.environ.get("COOKIE_SECURE", "")),
        upload_dir=os.environ.get("UPLOAD_DIR") or UPLOAD_DIR,
        proxy_hops=_hops(os.environ.get("PROXY_HOPS", "")),
    )


def _flag(value: str) -> bool:
    return value.strip().lower() in TRUE_WORDS


def _hops(value: str) -> int:
    text = value.strip() or "0"
    if not text.isdigit():
        raise ConfigError("PROXY_HOPS must be a whole number")
    return int(text)
