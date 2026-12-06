"""Template-style text for one pydantic error ("Must be ...")."""

from pydantic_core import ErrorDetails

VALUE_ERROR = "Value error, "
FIXED = {
    "missing": "This field is required.",
    "extra_forbidden": "This field is not allowed.",
    "string_type": "Must be text.",
}


def _length(error: ErrorDetails) -> str | None:
    ctx = error.get("ctx", {})
    if error["type"] == "string_too_short":
        return f"Must be at least {ctx['min_length']} characters."
    if error["type"] == "string_too_long":
        return f"Must be at most {ctx['max_length']} characters."
    return None


def _sentence(text: str) -> str:
    text = text.removeprefix(VALUE_ERROR)
    text = text[:1].upper() + text[1:]
    return text if text.endswith(".") else f"{text}."


def field_message(error: ErrorDetails) -> str:
    fixed = FIXED.get(error["type"])
    return fixed or _length(error) or _sentence(error["msg"])
