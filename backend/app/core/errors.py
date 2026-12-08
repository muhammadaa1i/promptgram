"""Domain errors raised by services and mapped to HTTP in api/errors."""


class DomainError(Exception):
    """Base for every error a service may raise on purpose."""

    code = "internal_error"
    status = 500
    summary: str | None = None  # top message when it differs from fields

    def __init__(self, message: str, field: str | None = None) -> None:
        super().__init__(message)
        self.message = message
        self.field = field

    def headers(self) -> dict[str, str]:
        return {}


class BodyError(DomainError):
    code = "validation_error"
    status = 422
    summary = "Some fields are not valid."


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


class ForbiddenError(DomainError):
    code = "forbidden"
    status = 403


class NotFoundError(DomainError):
    code = "not_found"
    status = 404


class PayloadTooLargeError(DomainError):
    code = "payload_too_large"
    status = 413


class AttachmentLimitError(DomainError):
    code = "attachment_limit"
    status = 409


class FileTooLargeError(DomainError):
    code = "file_too_large"
    status = 413


class UnsupportedFileTypeError(DomainError):
    code = "unsupported_file_type"
    status = 415


class RateLimitedError(DomainError):
    code = "rate_limited"
    status = 429

    def __init__(self, message: str, retry_after: int) -> None:
        super().__init__(message)
        self.retry_after = retry_after

    def headers(self) -> dict[str, str]:
        return {"Retry-After": str(self.retry_after)}
