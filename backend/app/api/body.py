"""Parse a JSON request body into a pydantic model, or answer 422."""

from flask import request
from pydantic import BaseModel, ValidationError

from app.services.errors import BodyError, PayloadTooLargeError

VALUE_ERROR = "Value error, "
MAX_JSON_BODY = 1024 * 1024


def _first_error(err: ValidationError) -> BodyError:
    first = err.errors()[0]
    field = str(first["loc"][0]) if first["loc"] else "body"
    message = first["msg"].removeprefix(VALUE_ERROR)
    return BodyError(f"{field}: {message}", field=field)


def _ensure_small() -> None:
    """JSON bodies stop at 1 MB; only uploads may be bigger."""
    if len(request.get_data(cache=True)) > MAX_JSON_BODY:
        raise PayloadTooLargeError("Request body is too large")


def parse_body[T: BaseModel](model: type[T]) -> T:
    _ensure_small()
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        raise BodyError("body: must be a JSON object", field="body")
    try:
        return model.model_validate(data)
    except ValidationError as err:
        raise _first_error(err) from err
