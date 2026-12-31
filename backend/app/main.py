"""FastAPI application entry point for Crimson Archive."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.core.exceptions import register_exception_handlers
from app.modules.auth.router import router as auth_router
from app.modules.cv.router import router as cv_router
from app.modules.health.router import router as health_router
from app.modules.media.router import router as media_router
from app.modules.portfolio.router import router as portfolio_router


def create_app() -> FastAPI:
    settings = get_settings()
    is_dev = settings.is_development

    application = FastAPI(
        title="Crimson Archive API",
        version="0.1.0",
        docs_url="/docs" if is_dev else None,
        redoc_url="/redoc" if is_dev else None,
        openapi_url="/openapi.json" if is_dev else None,
    )

    register_exception_handlers(application)

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    application.include_router(health_router, prefix=settings.api_v1_prefix)
    application.include_router(auth_router, prefix=settings.api_v1_prefix)
    application.include_router(media_router, prefix=settings.api_v1_prefix)
    application.include_router(cv_router, prefix=settings.api_v1_prefix)
    application.include_router(portfolio_router, prefix=settings.api_v1_prefix)
    return application


app = create_app()
