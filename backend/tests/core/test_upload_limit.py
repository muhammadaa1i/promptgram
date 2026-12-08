"""read_upload follows MAX_UPLOAD_BYTES; no database needed."""

import io

import pytest
from flask import Flask

from app.attachments.models import MAX_SIZE
from app.attachments.uploads import read_upload
from app.core.errors import FileTooLargeError
from app.core.flask_config import MIB
from app.core.settings import MAX_UPLOAD_MB_CEILING


def _read(limit: int, size: int) -> bytes:
    app = Flask(__name__)
    app.config["MAX_UPLOAD_BYTES"] = limit
    data = {"file": (io.BytesIO(b"x" * size), "a.png")}
    with app.test_request_context(method="POST", data=data):
        return read_upload().data


def test_a_file_at_a_lower_limit_is_read() -> None:
    assert len(_read(MIB, MIB)) == MIB


def test_one_byte_over_a_lower_limit_names_it() -> None:
    with pytest.raises(FileTooLargeError, match="at most 1 MB"):
        _read(MIB, MIB + 1)


def test_the_ceiling_matches_the_table_check() -> None:
    assert MAX_SIZE == MAX_UPLOAD_MB_CEILING * MIB
