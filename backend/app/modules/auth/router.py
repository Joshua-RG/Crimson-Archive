"""HTTP router for edit-lock authentication endpoints."""

from typing import Annotated

from fastapi import APIRouter, Depends, Request, Response

from app.core.config import Settings, get_settings
from app.core.security import (
    SESSION_COOKIE_NAME,
    AdminSessionDep,
    SlidingWindowRateLimiter,
    get_client_ip,
    get_unlock_rate_limiter,
    is_admin_request,
)
from app.modules.auth.schemas import AuthStatusResponse, UnlockRequest
from app.modules.auth.service import AuthService

router = APIRouter(prefix="/auth", tags=["auth"])


def get_auth_service(
    settings: Annotated[Settings, Depends(get_settings)],
    rate_limiter: Annotated[SlidingWindowRateLimiter, Depends(get_unlock_rate_limiter)],
) -> AuthService:
    return AuthService(settings=settings, rate_limiter=rate_limiter)


AuthServiceDep = Annotated[AuthService, Depends(get_auth_service)]
SettingsDep = Annotated[Settings, Depends(get_settings)]


@router.post("/unlock", response_model=AuthStatusResponse)
async def unlock(
    payload: UnlockRequest,
    request: Request,
    response: Response,
    service: AuthServiceDep,
    settings: SettingsDep,
) -> AuthStatusResponse:
    client_ip = get_client_ip(request)
    token = service.unlock(passphrase=payload.passphrase, client_ip=client_ip)
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=token,
        httponly=True,
        samesite="lax",
        secure=settings.cookie_secure,
        max_age=settings.jwt_expire_minutes * 60,
        path="/",
    )
    return AuthStatusResponse(is_admin=True)


@router.post("/lock", response_model=AuthStatusResponse)
async def lock(
    response: Response,
    _admin: AdminSessionDep,
    settings: SettingsDep,
) -> AuthStatusResponse:
    response.delete_cookie(
        key=SESSION_COOKIE_NAME,
        httponly=True,
        samesite="lax",
        secure=settings.cookie_secure,
        path="/",
    )
    return AuthStatusResponse(is_admin=False)


@router.get("/status", response_model=AuthStatusResponse)
async def status(
    request: Request,
    settings: SettingsDep,
) -> AuthStatusResponse:
    return AuthStatusResponse(is_admin=is_admin_request(request, settings))
