"""The test client mangles backslashes and CR/LF in file names,
so the name cleaner is checked directly."""

import pytest

from app.attachments.uploads import clean_name
from app.core.errors import BodyError


@pytest.mark.parametrize(
    ("sent", "kept"),
    [
        (r"C:\Users\me\photo.png", "photo.png"),
        ("../../etc/passwd.png", "passwd.png"),
        ("bad\r\nname.png", "badname.png"),
        ("  spaced.png  ", "spaced.png"),
    ],
)
def test_keeps_only_a_printable_base_name(sent: str, kept: str) -> None:
    assert clean_name(sent) == kept


@pytest.mark.parametrize("sent", ["", "dir/", "\r\n", "a" * 256])
def test_bad_names_are_refused(sent: str) -> None:
    with pytest.raises(BodyError):
        clean_name(sent)
