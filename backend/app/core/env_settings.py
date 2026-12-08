"""Settings read once from the environment.

Error messages name the variable, never its value, so a bad secret is
not printed when the app refuses to start.
"""

import os

from app.core.settings import (
    MAX_UPLOAD_MB_CEILING,
    REGISTER_LIMIT_DEFAULT,
    UPLOAD_DIR,
    ConfigError,
    Settings,
)

TRUE_WORDS = {"1", "true", "yes"}
FALSE_WORDS = {"", "0", "false", "no"}


def load_settings() -> Settings:
    """Read settings from env; raises ConfigError when one is bad."""
    return Settings(
        database_url=_env("DATABASE_URL"),
        secret_key=_env("SECRET_KEY"),
        commit_sha=_env("COMMIT_SHA") or "unknown",
        cookie_secure=_flag("SESSION_COOKIE_SECURE"),
        upload_dir=_env("UPLOAD_DIR") or UPLOAD_DIR,
        proxy_hops=_whole_number("PROXY_HOPS", 0),
        max_upload_mb=_whole_number("MAX_UPLOAD_MB", MAX_UPLOAD_MB_CEILING),
        log_level=_env("LOG_LEVEL").strip().upper() or "INFO",
        register_limit=_whole_number(
            "REGISTER_LIMIT_PER_MINUTE", REGISTER_LIMIT_DEFAULT
        ),
    )


def _env(name: str) -> str:
    return os.environ.get(name, "")


def _flag(name: str) -> bool:
    word = _env(name).strip().lower()
    if word in TRUE_WORDS:
        return True
    if word in FALSE_WORDS:
        return False
    raise ConfigError(f"{name} must be true or false")


def _whole_number(name: str, default: int) -> int:
    text = _env(name).strip()
    if not text:
        return default
    # isdigit() alone lets "²" through, and int() would then print it.
    if not (text.isascii() and text.isdigit()):
        raise ConfigError(f"{name} must be a whole number")
    return int(text)
