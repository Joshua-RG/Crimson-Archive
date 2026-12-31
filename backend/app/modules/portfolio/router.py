"""HTTP router for public Portfolio read endpoints and admin-protected write endpoints."""

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db_session
from app.core.security import AdminSessionDep
from app.modules.portfolio.repository import PortfolioRepository
from app.modules.portfolio.schemas import (
    PortfolioAggregateRead,
    ProjectCreate,
    ProjectPatch,
    ProjectRead,
)
from app.modules.portfolio.service import PortfolioService
from app.shared.types import DEFAULT_LANG, SupportedLang

router = APIRouter(prefix="/portfolio", tags=["portfolio"])


def get_portfolio_service(
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> PortfolioService:
    return PortfolioService(PortfolioRepository(session))


PortfolioServiceDep = Annotated[PortfolioService, Depends(get_portfolio_service)]
LangQuery = Annotated[SupportedLang, Query(description="Response language code (es or en).")]


@router.get("", response_model=PortfolioAggregateRead)
async def get_portfolio(
    service: PortfolioServiceDep,
    lang: LangQuery = DEFAULT_LANG,
    skill: Annotated[str | None, Query(description="Optional skill name filter.")] = None,
) -> PortfolioAggregateRead:
    return await service.get_portfolio(lang=lang, skill_name=skill)


@router.get("/projects/{project_id}", response_model=ProjectRead)
async def get_project(
    project_id: uuid.UUID,
    service: PortfolioServiceDep,
    lang: LangQuery = DEFAULT_LANG,
) -> ProjectRead:
    return await service.get_project(project_id, lang=lang)


@router.post("/projects", response_model=ProjectRead, status_code=status.HTTP_201_CREATED)
async def create_project(
    payload: ProjectCreate,
    _admin: AdminSessionDep,
    service: PortfolioServiceDep,
    lang: LangQuery = DEFAULT_LANG,
) -> ProjectRead:
    return await service.create_project(payload, lang=lang)


@router.patch("/projects/{project_id}", response_model=ProjectRead)
async def update_project(
    project_id: uuid.UUID,
    payload: ProjectPatch,
    _admin: AdminSessionDep,
    service: PortfolioServiceDep,
    lang: LangQuery = DEFAULT_LANG,
) -> ProjectRead:
    return await service.update_project(project_id, payload, lang=lang)


@router.delete("/projects/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(
    project_id: uuid.UUID,
    _admin: AdminSessionDep,
    service: PortfolioServiceDep,
) -> None:
    await service.delete_project(project_id)
