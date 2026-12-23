"""HTTP router for public read-only CV endpoints."""

from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db_session
from app.modules.cv.models import SkillCategory
from app.modules.cv.repository import CVRepository
from app.modules.cv.schemas import (
    CertificationRead,
    CVAggregateRead,
    EducationRead,
    ExperienceRead,
    InterestRead,
    LanguageRead,
    ProfileRead,
    SkillRead,
)
from app.modules.cv.service import CVService
from app.shared.types import DEFAULT_LANG, SupportedLang

router = APIRouter(prefix="/cv", tags=["cv"])


def get_cv_service(
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> CVService:
    return CVService(CVRepository(session))


CVServiceDep = Annotated[CVService, Depends(get_cv_service)]
LangQuery = Annotated[SupportedLang, Query(description="Response language code (es or en).")]


@router.get("", response_model=CVAggregateRead)
async def get_cv(
    service: CVServiceDep,
    lang: LangQuery = DEFAULT_LANG,
) -> CVAggregateRead:
    return await service.get_full_cv(lang=lang)


@router.get("/profile", response_model=ProfileRead)
async def get_profile(
    service: CVServiceDep,
    lang: LangQuery = DEFAULT_LANG,
) -> ProfileRead:
    return await service.get_profile(lang=lang)


@router.get("/experiences", response_model=list[ExperienceRead])
async def list_experiences(
    service: CVServiceDep,
    lang: LangQuery = DEFAULT_LANG,
) -> list[ExperienceRead]:
    return await service.list_experiences(lang=lang)


@router.get("/educations", response_model=list[EducationRead])
async def list_educations(
    service: CVServiceDep,
    lang: LangQuery = DEFAULT_LANG,
) -> list[EducationRead]:
    return await service.list_educations(lang=lang)


@router.get("/certifications", response_model=list[CertificationRead])
async def list_certifications(
    service: CVServiceDep,
    lang: LangQuery = DEFAULT_LANG,
) -> list[CertificationRead]:
    return await service.list_certifications(lang=lang)


@router.get("/skills", response_model=list[SkillRead])
async def list_skills(
    service: CVServiceDep,
    category: Annotated[SkillCategory | None, Query()] = None,
    include_experience_only: Annotated[bool, Query()] = False,
) -> list[SkillRead]:
    return await service.list_skills(
        category=category,
        include_experience_only=include_experience_only,
    )


@router.get("/languages", response_model=list[LanguageRead])
async def list_languages(
    service: CVServiceDep,
    lang: LangQuery = DEFAULT_LANG,
) -> list[LanguageRead]:
    return await service.list_languages(lang=lang)


@router.get("/interests", response_model=list[InterestRead])
async def list_interests(
    service: CVServiceDep,
    lang: LangQuery = DEFAULT_LANG,
) -> list[InterestRead]:
    return await service.list_interests(lang=lang)
