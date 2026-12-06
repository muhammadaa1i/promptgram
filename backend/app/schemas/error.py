"""The one error shape every failing request answers with."""

from pydantic import BaseModel


class ErrorBody(BaseModel):
    code: str
    message: str
    field: str | None = None

    def to_json(self) -> dict[str, str]:
        return self.model_dump(exclude_none=True)
