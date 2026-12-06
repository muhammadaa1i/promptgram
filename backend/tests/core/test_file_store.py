"""LocalFileStore on a temp folder, and how the app picks its store."""

import re
from pathlib import Path

from flask import Flask

from app.core.local_file_store import LocalFileStore
from app.core.storage import file_store, install_file_store


def test_save_writes_the_bytes_under_a_random_hex_name(
    tmp_path: Path,
) -> None:
    store = LocalFileStore(tmp_path / "new")
    name = store.save(b"abc")
    assert re.fullmatch(r"[0-9a-f]{32}", name)
    assert (tmp_path / "new" / name).read_bytes() == b"abc"


def test_two_saves_get_two_names(tmp_path: Path) -> None:
    store = LocalFileStore(tmp_path)
    assert store.save(b"a") != store.save(b"a")


def test_path_is_the_name_inside_the_root(tmp_path: Path) -> None:
    assert LocalFileStore(tmp_path).path("x1") == tmp_path / "x1"


def test_remove_deletes_and_a_missing_file_is_fine(tmp_path: Path) -> None:
    store = LocalFileStore(tmp_path)
    name = store.save(b"a")
    store.remove([name, "never-there"])
    assert list(tmp_path.iterdir()) == []


def test_the_default_store_uses_upload_dir(tmp_path: Path) -> None:
    app = Flask(__name__)
    app.config["UPLOAD_DIR"] = str(tmp_path)
    install_file_store(app)
    with app.app_context():
        assert file_store().path("n") == tmp_path / "n"


def test_an_installed_store_replaces_the_default(tmp_path: Path) -> None:
    app = Flask(__name__)
    other = LocalFileStore(tmp_path / "other")
    install_file_store(app, other)
    with app.app_context():
        assert file_store() is other
