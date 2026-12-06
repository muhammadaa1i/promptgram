"""Answer of GET /api/health."""

from typing import Literal

from pydantic import BaseModel


class HealthBody(BaseModel):
    status: Literal["ok", "degraded"]
    version: str
    db: Literal["ok", "error"]
