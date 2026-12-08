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
    [
        ("1", True),
        ("true", True),
        (" YES ", True),
        ("0", False),
        ("False", False),
        ("no", False),
        ("", False),
    ],
)
def test_session_cookie_secure_env(
    monkeypatch: pytest.MonkeyPatch, raw: str, secure: bool
) -> None:
    _base(monkeypatch)
    monkeypatch.setenv("SESSION_COOKIE_SECURE", raw)
    settings = load_settings()
    assert flask_config(settings)["SESSION_COOKIE_SECURE"] is secure


def test_old_cookie_secure_name_is_ignored(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _base(monkeypatch)
    monkeypatch.delenv("SESSION_COOKIE_SECURE", raising=False)
    monkeypatch.setenv("COOKIE_SECURE", "1")
    assert load_settings().cookie_secure is False


def _base(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("DATABASE_URL", URL)
    monkeypatch.setenv("SECRET_KEY", SECRET)
    names = ("SESSION_COOKIE_SECURE", "MAX_UPLOAD_MB", "LOG_LEVEL")
    for name in (*names, "REGISTER_LIMIT_PER_MINUTE"):
        monkeypatch.delenv(name, raising=False)


def test_defaults_keep_todays_upload_limit(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _base(monkeypatch)
    config = flask_config(load_settings())
    assert config["MAX_UPLOAD_BYTES"] == 5 * 1024 * 1024
    assert config["MAX_CONTENT_LENGTH"] == 5 * 1024 * 1024 + 64 * 1024


def test_max_upload_mb_lowers_both_limits(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _base(monkeypatch)
    monkeypatch.setenv("MAX_UPLOAD_MB", " 2 ")
    config = flask_config(load_settings())
    assert config["MAX_UPLOAD_BYTES"] == 2 * 1024 * 1024
    assert config["MAX_CONTENT_LENGTH"] == 2 * 1024 * 1024 + 64 * 1024


@pytest.mark.parametrize(("raw", "level"), [("", "INFO"), (" debug", "DEBUG")])
def test_log_level_from_env(
    monkeypatch: pytest.MonkeyPatch, raw: str, level: str
) -> None:
    _base(monkeypatch)
    monkeypatch.setenv("LOG_LEVEL", raw)
    assert load_settings().log_level == level


@pytest.mark.parametrize(
    ("name", "raw"),
    [
        ("SESSION_COOKIE_SECURE", "maybe-s3cret"),
        ("MAX_UPLOAD_MB", "0"),
        ("MAX_UPLOAD_MB", "6"),
        ("MAX_UPLOAD_MB", "5mb-s3cret"),
        ("LOG_LEVEL", "loud-s3cret"),
        ("PROXY_HOPS", "x-s3cret"),
        ("REGISTER_LIMIT_PER_MINUTE", "1001"),
        ("REGISTER_LIMIT_PER_MINUTE", "5x-s3cret"),
        ("PROXY_HOPS", "²"),
        ("MAX_UPLOAD_MB", "²"),
        ("REGISTER_LIMIT_PER_MINUTE", "²"),
        ("REGISTER_LIMIT_PER_MINUTE", "٥"),
    ],
)
def test_bad_env_is_refused_without_its_value(
    monkeypatch: pytest.MonkeyPatch, name: str, raw: str
) -> None:
    _base(monkeypatch)
    monkeypatch.setenv(name, raw)
    with pytest.raises(ConfigError, match=name) as err:
        load_settings()
    assert raw not in str(err.value)


def test_short_secret_is_refused_without_its_value(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _base(monkeypatch)
    monkeypatch.setenv("SECRET_KEY", "tiny-s3cret")
    with pytest.raises(ConfigError, match="SECRET_KEY") as err:
        load_settings()
    assert "tiny-s3cret" not in str(err.value)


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


def test_register_limit_defaults_to_the_spec_5(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _base(monkeypatch)
    assert flask_config(load_settings())["REGISTER_LIMIT"] == 5


@pytest.mark.parametrize(("raw", "limit"), [("", 5), (" 50 ", 50)])
def test_register_limit_from_env(
    monkeypatch: pytest.MonkeyPatch, raw: str, limit: int
) -> None:
    _base(monkeypatch)
    monkeypatch.setenv("REGISTER_LIMIT_PER_MINUTE", raw)
    assert flask_config(load_settings())["REGISTER_LIMIT"] == limit


def test_register_limit_of_0_is_refused(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _base(monkeypatch)
    monkeypatch.setenv("REGISTER_LIMIT_PER_MINUTE", "0")
    with pytest.raises(ConfigError, match="REGISTER_LIMIT_PER_MINUTE"):
        load_settings()
