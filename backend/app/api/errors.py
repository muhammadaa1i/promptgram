"""Turns every error into JSON {code, message[, field]}."""

from flask import Flask, Response, current_app, jsonify
from werkzeug.exceptions import HTTPException

from app.schemas.error import ErrorBody
from app.services.errors import DomainError

HTTP_CODES = {
    400: ("validation_error", "Invalid request"),
    404: ("not_found", "Not found"),
    405: ("method_not_allowed", "Method not allowed"),
    413: ("validation_error", "Request body is too large"),
}
INTERNAL = ("internal_error", "Something went wrong")


def _answer(body: ErrorBody, status: int) -> tuple[Response, int]:
    return jsonify(body.to_json()), status


def _domain(err: DomainError) -> tuple[Response, int, dict[str, str]]:
    body = ErrorBody(code=err.code, message=err.message, field=err.field)
    return jsonify(body.to_json()), err.status, err.headers()


def _http(err: HTTPException) -> tuple[Response, int]:
    status = err.code or 500
    fallback = ("bad_request", err.name) if status < 500 else INTERNAL
    code, message = HTTP_CODES.get(status, fallback)
    return _answer(ErrorBody(code=code, message=message), status)


def _unexpected(err: Exception) -> tuple[Response, int]:
    current_app.logger.exception("Unhandled error", exc_info=err)
    code, message = INTERNAL
    return _answer(ErrorBody(code=code, message=message), 500)


def register_error_handlers(app: Flask) -> None:
    app.register_error_handler(DomainError, _domain)
    app.register_error_handler(HTTPException, _http)
    app.register_error_handler(Exception, _unexpected)
