"""Settings: the safety checks, reading the env, the Flask keys."""

import pytest

from app.core.env_settings import load_settings
from app.core.flask_config import flask_config
from app.core.settings import ConfigError, Settings

URL = "postgresql+psycopg://u:p@localhost/promptgram_test"
SECRET = "s" * 32


def test_missing_database_url_is_refused() -> None:
    with pytest.raises(ConfigError, match="DATABASE_URL"):
        Settings(database_url="", secret_key=SECRET)


def test_short_secret_key_is_refused() -> None:
    with pytest.raises(ConfigError, match="SECRET_KEY"):
        Settings(database_url=URL, secret_key="short")


def test_settings_come_from_env(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("DATABASE_URL", URL)
    monkeypatch.setenv("SECRET_KEY", SECRET)
    monkeypatch.setenv("COMMIT_SHA", "deadbee")
    settings = load_settings()
    assert settings.commit_sha == "deadbee"
    assert flask_config(settings)["SQLALCHEMY_DATABASE_URI"] == URL


def test_commit_defaults_to_unknown(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("DATABASE_URL", URL)
    monkeypatch.setenv("SECRET_KEY", SECRET)
    monkeypatch.delenv("COMMIT_SHA", raising=False)
    assert load_settings().commit_sha == "unknown"


def test_placeholder_secret_key_is_refused() -> None:
    with pytest.raises(ConfigError, match="placeholder"):
        Settings(
            database_url=URL,
            secret_key="change-me-to-at-least-32-random-characters",
        )


def test_flask_config_has_no_removed_keys() -> None:
    config = flask_config(Settings(database_url=URL, secret_key=SECRET))
    assert "JSON_SORT_KEYS" not in config


@pytest.mark.parametrize(
    ("raw", "secure"),
    [("1", True), ("true", True), (" YES ", True), ("0", False), ("", False)],
)
def test_cookie_secure_env(
    monkeypatch: pytest.MonkeyPatch, raw: str, secure: bool
) -> None:
    monkeypatch.setenv("DATABASE_URL", URL)
    monkeypatch.setenv("SECRET_KEY", SECRET)
    monkeypatch.setenv("COOKIE_SECURE", raw)
    settings = load_settings()
    assert flask_config(settings)["SESSION_COOKIE_SECURE"] is secure


def _env(monkeypatch: pytest.MonkeyPatch, hops: str) -> None:
    monkeypatch.setenv("DATABASE_URL", URL)
    monkeypatch.setenv("SECRET_KEY", SECRET)
    monkeypatch.setenv("PROXY_HOPS", hops)


@pytest.mark.parametrize(("raw", "hops"), [("", 0), ("1", 1), (" 2 ", 2)])
def test_proxy_hops_come_from_env(
    monkeypatch: pytest.MonkeyPatch, raw: str, hops: int
) -> None:
    _env(monkeypatch, raw)
    assert load_settings().proxy_hops == hops


@pytest.mark.parametrize("raw", ["-1", "one", "4"])
def test_bad_proxy_hops_are_refused(
    monkeypatch: pytest.MonkeyPatch, raw: str
) -> None:
    _env(monkeypatch, raw)
    with pytest.raises(ConfigError, match="PROXY_HOPS"):
        load_settings()
