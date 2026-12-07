"""The app's settings and their safety checks."""

from dataclasses import dataclass
from pathlib import Path

MIN_SECRET_LENGTH = 32
PLACEHOLDER_MARK = "change-me"
UPLOAD_DIR = "/data/uploads"
MAX_PROXY_HOPS = 3
# The attachments table refuses files over 5 MB (ck_attachments_size),
# so a bigger limit needs a migration first.
MAX_UPLOAD_MB_CEILING = 5
LOG_LEVELS = ("DEBUG", "INFO", "WARNING", "ERROR")
MIGRATIONS_DIR = str(Path(__file__).resolve().parents[2] / "migrations")


class ConfigError(RuntimeError):
    """A required setting is missing or unsafe. Never holds its value."""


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
    max_upload_mb: int = MAX_UPLOAD_MB_CEILING
    log_level: str = "INFO"

    def __post_init__(self) -> None:
        _check_database_url(self.database_url)
        _check_secret_key(self.secret_key)
        _check_range("PROXY_HOPS", self.proxy_hops, 0, MAX_PROXY_HOPS)
        _check_range(
            "MAX_UPLOAD_MB", self.max_upload_mb, 1, MAX_UPLOAD_MB_CEILING
        )
        if self.log_level not in LOG_LEVELS:
            raise ConfigError(f"LOG_LEVEL must be one of {LOG_LEVELS}")


def _check_database_url(url: str) -> None:
    if not url:
        raise ConfigError("DATABASE_URL is required")


def _check_secret_key(secret: str) -> None:
    if len(secret) < MIN_SECRET_LENGTH:
        raise ConfigError(
            f"SECRET_KEY must be at least {MIN_SECRET_LENGTH} chars"
        )
    if PLACEHOLDER_MARK in secret:
        raise ConfigError("SECRET_KEY is the .env.example placeholder")


def _check_range(name: str, value: int, low: int, high: int) -> None:
    if not low <= value <= high:
        raise ConfigError(f"{name} must be {low}-{high}")
