"""Text field rules. Lengths count characters of the trimmed value."""

from typing import Annotated

from pydantic import AfterValidator


def _check(value: str, max_len: int) -> str:
    if "\x00" in value:
        raise ValueError("Must not contain NUL characters.")
    trimmed = value.strip()
    if not 1 <= len(trimmed) <= max_len:
        raise ValueError(f"Must be 1 to {max_len} characters.")
    return trimmed


def trimmed_text(max_len: int) -> AfterValidator:
    """Stored trimmed (titles, models, comments)."""
    return AfterValidator(lambda value: _check(value, max_len))


def _kept(value: str, max_len: int) -> str:
    _check(value, max_len)
    return value


def kept_text(max_len: int) -> AfterValidator:
    """Stored exactly as sent (prompts: indentation matters)."""
    return AfterValidator(lambda value: _kept(value, max_len))


def _optional(value: str | None, max_len: int) -> str | None:
    if value is None or not value.strip():
        return None
    return _kept(value, max_len)


def optional_text(max_len: int) -> AfterValidator:
    """Kept as sent; empty, blank or null means none (description)."""
    return AfterValidator(lambda value: _optional(value, max_len))


def _optional_trimmed(value: str | None, max_len: int) -> str | None:
    if value is None or not value.strip():
        return None
    return _check(value, max_len)


def optional_trimmed_text(max_len: int) -> AfterValidator:
    """Stored trimmed; empty, blank or null means none (model)."""
    return AfterValidator(lambda value: _optional_trimmed(value, max_len))


Title = Annotated[str, trimmed_text(120)]
Model = Annotated[str | None, optional_trimmed_text(60)]
Prompt = Annotated[str, kept_text(10000)]
Description = Annotated[str | None, optional_text(2000)]
CommentBody = Annotated[str, trimmed_text(1000)]
