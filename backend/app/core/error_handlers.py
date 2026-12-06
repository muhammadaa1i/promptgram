"""Turns every error into JSON {code, message[, field]}."""

from flask import Flask, Response, current_app, jsonify
from werkzeug.exceptions import HTTPException

from app.core.errors import DomainError
from app.core.schemas.error import ErrorBody

HTTP_CODES = {
    400: ("validation_error", "Invalid request"),
    401: ("unauthorized", "Login required"),
    403: ("forbidden", "Not allowed"),
    404: ("not_found", "Not found"),
    405: ("method_not_allowed", "Method not allowed"),
    409: ("conflict", "Conflict"),
    413: ("payload_too_large", "Request body is too large"),
    422: ("validation_error", "Invalid request"),
    429: ("rate_limited", "Too many requests"),
}
BODY_HEADERS = {"content-type", "content-length"}
INTERNAL = ("internal_error", "Something went wrong")


def _answer(body: ErrorBody, status: int) -> tuple[Response, int]:
    return jsonify(body.to_json()), status


def _domain(err: DomainError) -> tuple[Response, int, dict[str, str]]:
    body = ErrorBody(code=err.code, message=err.message, field=err.field)
    return jsonify(body.to_json()), err.status, err.headers()


def _kept_headers(err: HTTPException) -> list[tuple[str, str]]:
    """Headers such as `Allow` or `Retry-After`, minus body headers."""
    headers = err.get_response().headers
    return [(k, v) for k, v in headers if k.lower() not in BODY_HEADERS]


def _http(err: HTTPException) -> tuple[Response, int]:
    status = err.code or 500
    fallback = ("bad_request", err.name) if status < 500 else INTERNAL
    code, message = HTTP_CODES.get(status, fallback)
    res, status = _answer(ErrorBody(code=code, message=message), status)
    res.headers.extend(_kept_headers(err))
    return res, status


def _unexpected(err: Exception) -> tuple[Response, int]:
    current_app.logger.exception("Unhandled error", exc_info=err)
    code, message = INTERNAL
    return _answer(ErrorBody(code=code, message=message), 500)


def register_error_handlers(app: Flask) -> None:
    app.register_error_handler(DomainError, _domain)
    app.register_error_handler(HTTPException, _http)
    app.register_error_handler(Exception, _unexpected)
