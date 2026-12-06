"""Answer of GET /api/health."""

from typing import Literal

from pydantic import BaseModel


class HealthBody(BaseModel):
    status: Literal["ok"] = "ok"
    commit: str
    db: Literal["ok"] = "ok"
