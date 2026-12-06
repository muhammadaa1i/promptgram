import pytest
from pydantic import BaseModel, ConfigDict, Field, ValidationError

from app.core.field_messages import field_message


class _Body(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: str = Field(min_length=2, max_length=3)


def _message(data: object) -> str:
    with pytest.raises(ValidationError) as caught:
        _Body.model_validate(data)
    return field_message(caught.value.errors()[0])


@pytest.mark.parametrize(
    ("data", "text"),
    [
        ({}, "This field is required."),
        ({"name": "ab", "x": 1}, "This field is not allowed."),
        ({"name": 5}, "Must be text."),
        ({"name": "a"}, "Must be at least 2 characters."),
        ({"name": "abcd"}, "Must be at most 3 characters."),
    ],
)
def test_pydantic_errors_get_template_text(data: object, text: str) -> None:
    assert _message(data) == text


def test_value_error_becomes_a_sentence() -> None:
    error = {"type": "value_error", "msg": "Value error, must be odd"}
    assert field_message(error) == "Must be odd."  # type: ignore[arg-type]


def test_text_with_a_full_stop_is_kept() -> None:
    error = {"type": "value_error", "msg": "Value error, Must be odd."}
    assert field_message(error) == "Must be odd."  # type: ignore[arg-type]
