"""The app's settings and their safety checks."""

from dataclasses import dataclass
from pathlib import Path

MIN_SECRET_LENGTH = 32
PLACEHOLDER_MARK = "change-me"
UPLOAD_DIR = "/data/uploads"
MAX_PROXY_HOPS = 3
MIGRATIONS_DIR = str(Path(__file__).resolve().parents[2] / "migrations")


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
