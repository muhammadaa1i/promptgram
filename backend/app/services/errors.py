"""Domain errors raised by services and mapped to HTTP in api/errors."""


class DomainError(Exception):
    """Base for every error a service may raise on purpose."""

    code = "internal_error"
    status = 500

    def __init__(self, message: str, field: str | None = None) -> None:
        super().__init__(message)
        self.message = message
        self.field = field


class DatabaseUnavailableError(DomainError):
    code = "db_unavailable"
    status = 503


class BodyError(DomainError):
    code = "validation_error"
    status = 422


class UnauthorizedError(DomainError):
    code = "unauthorized"
    status = 401


class InvalidCredentialsError(DomainError):
    code = "invalid_credentials"
    status = 401


class CsrfError(DomainError):
    code = "csrf_failed"
    status = 403


class ConflictError(DomainError):
    code = "conflict"
    status = 409
