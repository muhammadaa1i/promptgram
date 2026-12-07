"""The one error shape every failing request answers with:
`{"error": {"code", "message", "fields"?}}`."""

from pydantic import BaseModel


class ErrorDetail(BaseModel):
    code: str
    message: str
    # Field name -> what is wrong with it; only when a field is to blame.
    fields: dict[str, str] | None = None


class ErrorBody(BaseModel):
    error: ErrorDetail

    def to_json(self) -> dict[str, object]:
        return self.model_dump(exclude_none=True)


def error_body(
    code: str, message: str, fields: dict[str, str] | None = None
) -> ErrorBody:
    return ErrorBody(
        error=ErrorDetail(code=code, message=message, fields=fields)
    )
