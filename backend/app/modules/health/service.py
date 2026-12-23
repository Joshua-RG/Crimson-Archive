"""Health check service verifying PostgreSQL and MinIO reachability."""

import asyncpg
import httpx

from app.core.config import get_settings
from app.modules.health.schemas import DependencyCheck, HealthDependencies, HealthResponse

HEALTH_TIMEOUT_SECONDS = 3.0


def _normalize_asyncpg_dsn(database_url: str) -> str:
    # asyncpg expects postgresql:// rather than SQLAlchemy's postgresql+asyncpg:// dialect prefix
    if database_url.startswith("postgresql+asyncpg://"):
        return database_url.replace("postgresql+asyncpg://", "postgresql://", 1)
    return database_url


class HealthCheckService:
    def __init__(
        self,
        database_url: str | None = None,
        minio_endpoint: str | None = None,
        minio_bucket: str | None = None,
    ) -> None:
        settings = get_settings()
        self._database_url = database_url if database_url is not None else settings.database_url
        raw_endpoint = minio_endpoint if minio_endpoint is not None else settings.minio_endpoint
        self._minio_endpoint = raw_endpoint.rstrip("/")
        self._minio_bucket = minio_bucket if minio_bucket is not None else settings.minio_bucket

    async def check(self) -> HealthResponse:
        database_status = await self._check_database()
        storage_status = await self._check_storage()

        overall_status = (
            "ok" if database_status.status == "ok" and storage_status.status == "ok" else "degraded"
        )
        return HealthResponse(
            status=overall_status,
            service="crimson-archive-api",
            dependencies=HealthDependencies(
                database=database_status,
                storage=storage_status,
            ),
        )

    async def _check_database(self) -> DependencyCheck:
        if not self._database_url:
            return DependencyCheck(status="error", detail="DATABASE_URL is not configured")

        connection: asyncpg.Connection | None = None
        try:
            dsn = _normalize_asyncpg_dsn(self._database_url)
            connection = await asyncpg.connect(dsn=dsn, timeout=HEALTH_TIMEOUT_SECONDS)
            await connection.fetchval("SELECT 1")
            return DependencyCheck(status="ok")
        except Exception as exc:
            return DependencyCheck(status="error", detail=type(exc).__name__)
        finally:
            if connection is not None:
                await connection.close()

    async def _check_storage(self) -> DependencyCheck:
        if not self._minio_endpoint:
            return DependencyCheck(status="error", detail="MINIO_ENDPOINT is not configured")

        live_url = f"{self._minio_endpoint}/minio/health/live"
        bucket_url = f"{self._minio_endpoint}/{self._minio_bucket}"
        try:
            async with httpx.AsyncClient(timeout=HEALTH_TIMEOUT_SECONDS) as client:
                live_response = await client.get(live_url)
                if live_response.status_code != 200:
                    return DependencyCheck(
                        status="error",
                        detail=f"MinIO live probe returned {live_response.status_code}",
                    )
                bucket_response = await client.head(bucket_url)
                if bucket_response.status_code == 404:
                    return DependencyCheck(
                        status="error",
                        detail=f"Bucket {self._minio_bucket} not found",
                    )
            return DependencyCheck(status="ok")
        except Exception as exc:
            return DependencyCheck(status="error", detail=type(exc).__name__)
