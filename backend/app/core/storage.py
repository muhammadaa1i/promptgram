"""Which FileStore the app uses: installed once by create_app."""

from pathlib import Path

from flask import Flask, current_app

from app.core.file_store import FileStore
from app.core.local_file_store import LocalFileStore

EXTENSION = "file_store"


def install_file_store(app: Flask, store: FileStore | None = None) -> None:
    """`store`, or files on disk under UPLOAD_DIR."""
    if store is None:
        store = LocalFileStore(Path(app.config["UPLOAD_DIR"]))
    app.extensions[EXTENSION] = store


def file_store() -> FileStore:
    store: FileStore = current_app.extensions[EXTENSION]
    return store
