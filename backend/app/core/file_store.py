"""The FileStore port: where attachment bytes live. Services take one,
so a test can hand them another (ADR 0042)."""

from pathlib import Path
from typing import Protocol


class FileStore(Protocol):
    def path(self, stored_name: str) -> Path:
        """Where the file with this name is read from."""

    def save(self, data: bytes) -> str:
        """Store `data` under a new name and return that name."""

    def remove(self, stored_names: list[str]) -> None:
        """Delete these files; one already gone is fine."""
