from typing import Literal

from pydantic import BaseModel


class DependencyCheck(BaseModel):
    status: Literal["ok", "error"]
    detail: str | None = None


class HealthDependencies(BaseModel):
    database: DependencyCheck
    storage: DependencyCheck


class HealthResponse(BaseModel):
    status: Literal["ok", "degraded"]
    service: str
    dependencies: HealthDependencies
