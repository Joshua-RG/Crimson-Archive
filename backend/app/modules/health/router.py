from typing import Annotated

from fastapi import APIRouter, Depends, Response, status

from app.modules.health.schemas import HealthResponse
from app.modules.health.service import HealthCheckService

router = APIRouter(tags=["health"])


def get_health_service() -> HealthCheckService:
    return HealthCheckService()


@router.get("/health", response_model=HealthResponse)
async def get_health(
    response: Response,
    service: Annotated[HealthCheckService, Depends(get_health_service)],
) -> HealthResponse:
    result = await service.check()
    if result.status != "ok":
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    return result
