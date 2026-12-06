"""A bad env value stops `wsgi` with exit 1 and never prints the value."""

import os
import subprocess
import sys
from pathlib import Path

import pytest

BACKEND = Path(__file__).resolve().parents[2]
GOOD = {
    "DATABASE_URL": "postgresql+psycopg://u:p@localhost/promptgram_test",
    "SECRET_KEY": "s" * 40,
}


@pytest.mark.parametrize(
    ("name", "raw"),
    [
        ("SESSION_COOKIE_SECURE", "on-s3cret"),
        ("MAX_UPLOAD_MB", "9-s3cret"),
        ("LOG_LEVEL", "loud-s3cret"),
        ("SECRET_KEY", "tiny-s3cret"),
    ],
)
def test_bad_value_exits_1_without_printing_it(name: str, raw: str) -> None:
    env = {**os.environ, **GOOD, name: raw}
    run = subprocess.run(
        [sys.executable, "-c", "import wsgi"],
        cwd=BACKEND,
        env=env,
        capture_output=True,
        text=True,
        timeout=60,
    )
    assert run.returncode == 1
    assert name in run.stderr
    assert "s3cret" not in run.stderr + run.stdout
