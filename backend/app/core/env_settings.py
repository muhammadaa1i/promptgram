"""Settings read once from the environment."""

import os

from app.core.settings import UPLOAD_DIR, ConfigError, Settings

TRUE_WORDS = {"1", "true", "yes"}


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
