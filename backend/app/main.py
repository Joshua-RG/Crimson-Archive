"""FastAPI application entry point for Crimson Archive."""

import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.modules.health.router import router as health_router


def _parse_cors_origins(raw_origins: str) -> list[str]:
    return [origin.strip() for origin in raw_origins.split(",") if origin.strip()]


def create_app() -> FastAPI:
    app_env = os.getenv("APP_ENV", "development").lower()
    api_prefix = os.getenv("API_V1_PREFIX", "/api/v1")
    cors_origins = _parse_cors_origins(os.getenv("CORS_ORIGINS", "http://localhost:3000"))

    is_dev = app_env == "development"
    application = FastAPI(
        title="Crimson Archive API",
        version="0.1.0",
        docs_url="/docs" if is_dev else None,
        redoc_url="/redoc" if is_dev else None,
        openapi_url="/openapi.json" if is_dev else None,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    application.include_router(health_router, prefix=api_prefix)
    return application


app = create_app()
