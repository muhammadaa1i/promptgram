"""Settings read once from the environment."""

import os
from dataclasses import dataclass
from pathlib import Path
from typing import Any

MIN_SECRET_LENGTH = 32
PLACEHOLDER_MARK = "change-me"
MIGRATIONS_DIR = str(Path(__file__).resolve().parent.parent / "migrations")


class ConfigError(RuntimeError):
    """A required setting is missing or unsafe."""


@dataclass(frozen=True)
class Settings:
    database_url: str
    secret_key: str
    commit_sha: str = "unknown"
    migrations_dir: str = MIGRATIONS_DIR

    def __post_init__(self) -> None:
        if not self.database_url:
            raise ConfigError("DATABASE_URL is required")
        if len(self.secret_key) < MIN_SECRET_LENGTH:
            raise ConfigError(
                f"SECRET_KEY must be at least {MIN_SECRET_LENGTH} chars"
            )
        if PLACEHOLDER_MARK in self.secret_key:
            raise ConfigError("SECRET_KEY is the .env.example placeholder")

    def flask_config(self) -> dict[str, Any]:
        return {
            "SECRET_KEY": self.secret_key,
            "SQLALCHEMY_DATABASE_URI": self.database_url,
            "SQLALCHEMY_ENGINE_OPTIONS": {
                "pool_pre_ping": True,
                "connect_args": {"connect_timeout": 3},
            },
            "COMMIT_SHA": self.commit_sha,
        }


def load_settings() -> Settings:
    """Read settings from env; raises ConfigError when one is missing."""
    return Settings(
        database_url=os.environ.get("DATABASE_URL", ""),
        secret_key=os.environ.get("SECRET_KEY", ""),
        commit_sha=os.environ.get("COMMIT_SHA") or "unknown",
    )
