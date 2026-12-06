"""Attachment bytes on local disk: <root>/<32 random hex>, no extension."""

from pathlib import Path
from secrets import token_hex


class LocalFileStore:
    def __init__(self, root: Path) -> None:
        self._root = root

    def path(self, stored_name: str) -> Path:
        return self._root / stored_name

    def save(self, data: bytes) -> str:
        self._root.mkdir(parents=True, exist_ok=True)
        stored_name = token_hex(16)
        with self.path(stored_name).open("xb") as out:
            out.write(data)
        return stored_name

    def remove(self, stored_names: list[str]) -> None:
        for stored_name in stored_names:
            self.path(stored_name).unlink(missing_ok=True)
