import httpx
import pytest

from app.main import create_app
from app.modules.health.router import get_health_service
from app.modules.health.schemas import DependencyCheck, HealthDependencies, HealthResponse


class _StubHealthService:
    def __init__(self, result: HealthResponse) -> None:
        self._result = result

    async def check(self) -> HealthResponse:
        return self._result


@pytest.mark.asyncio
async def test_health_returns_200_when_dependencies_are_healthy() -> None:
    app = create_app()
    expected = HealthResponse(
        status="ok",
        service="crimson-archive-api",
        dependencies=HealthDependencies(
            database=DependencyCheck(status="ok"),
            storage=DependencyCheck(status="ok"),
        ),
    )
    app.dependency_overrides[get_health_service] = lambda: _StubHealthService(expected)

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/v1/health")

    assert response.status_code == 200
    assert response.json() == expected.model_dump()


@pytest.mark.asyncio
async def test_health_returns_503_when_dependency_fails() -> None:
    app = create_app()
    expected = HealthResponse(
        status="degraded",
        service="crimson-archive-api",
        dependencies=HealthDependencies(
            database=DependencyCheck(status="error", detail="ConnectionRefusedError"),
            storage=DependencyCheck(status="ok"),
        ),
    )
    app.dependency_overrides[get_health_service] = lambda: _StubHealthService(expected)

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/v1/health")

    assert response.status_code == 503
    assert response.json() == expected.model_dump()
