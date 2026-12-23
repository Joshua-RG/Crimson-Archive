"""HTTP router for public CV read endpoints and admin-protected write endpoints."""

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db_session
from app.core.security import AdminSessionDep
from app.modules.cv.models import SkillCategory
from app.modules.cv.repository import CVRepository
from app.modules.cv.schemas import (
    CertificationCreate,
    CertificationPatch,
    CertificationRead,
    CVAggregateRead,
    EducationCreate,
    EducationPatch,
    EducationRead,
    ExperienceCreate,
    ExperiencePatch,
    ExperienceRead,
    InterestCreate,
    InterestPatch,
    InterestRead,
    LanguageCreate,
    LanguagePatch,
    LanguageRead,
    ProfilePatch,
    ProfileRead,
    SkillCreate,
    SkillPatch,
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


@router.patch("/profile", response_model=ProfileRead)
async def update_profile(
    payload: ProfilePatch,
    _admin: AdminSessionDep,
    service: CVServiceDep,
    lang: LangQuery = DEFAULT_LANG,
) -> ProfileRead:
    return await service.update_profile(payload, lang=lang)


@router.get("/experiences", response_model=list[ExperienceRead])
async def list_experiences(
    service: CVServiceDep,
    lang: LangQuery = DEFAULT_LANG,
) -> list[ExperienceRead]:
    return await service.list_experiences(lang=lang)


@router.post("/experiences", response_model=ExperienceRead, status_code=status.HTTP_201_CREATED)
async def create_experience(
    payload: ExperienceCreate,
    _admin: AdminSessionDep,
    service: CVServiceDep,
    lang: LangQuery = DEFAULT_LANG,
) -> ExperienceRead:
    return await service.create_experience(payload, lang=lang)


@router.patch("/experiences/{experience_id}", response_model=ExperienceRead)
async def update_experience(
    experience_id: uuid.UUID,
    payload: ExperiencePatch,
    _admin: AdminSessionDep,
    service: CVServiceDep,
    lang: LangQuery = DEFAULT_LANG,
) -> ExperienceRead:
    return await service.update_experience(experience_id, payload, lang=lang)


@router.delete("/experiences/{experience_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_experience(
    experience_id: uuid.UUID,
    _admin: AdminSessionDep,
    service: CVServiceDep,
) -> None:
    await service.delete_experience(experience_id)


@router.get("/educations", response_model=list[EducationRead])
async def list_educations(
    service: CVServiceDep,
    lang: LangQuery = DEFAULT_LANG,
) -> list[EducationRead]:
    return await service.list_educations(lang=lang)


@router.post("/educations", response_model=EducationRead, status_code=status.HTTP_201_CREATED)
async def create_education(
    payload: EducationCreate,
    _admin: AdminSessionDep,
    service: CVServiceDep,
    lang: LangQuery = DEFAULT_LANG,
) -> EducationRead:
    return await service.create_education(payload, lang=lang)


@router.patch("/educations/{education_id}", response_model=EducationRead)
async def update_education(
    education_id: uuid.UUID,
    payload: EducationPatch,
    _admin: AdminSessionDep,
    service: CVServiceDep,
    lang: LangQuery = DEFAULT_LANG,
) -> EducationRead:
    return await service.update_education(education_id, payload, lang=lang)


@router.delete("/educations/{education_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_education(
    education_id: uuid.UUID,
    _admin: AdminSessionDep,
    service: CVServiceDep,
) -> None:
    await service.delete_education(education_id)


@router.get("/certifications", response_model=list[CertificationRead])
async def list_certifications(
    service: CVServiceDep,
    lang: LangQuery = DEFAULT_LANG,
) -> list[CertificationRead]:
    return await service.list_certifications(lang=lang)


@router.post(
    "/certifications",
    response_model=CertificationRead,
    status_code=status.HTTP_201_CREATED,
)
async def create_certification(
    payload: CertificationCreate,
    _admin: AdminSessionDep,
    service: CVServiceDep,
    lang: LangQuery = DEFAULT_LANG,
) -> CertificationRead:
    return await service.create_certification(payload, lang=lang)


@router.patch("/certifications/{certification_id}", response_model=CertificationRead)
async def update_certification(
    certification_id: uuid.UUID,
    payload: CertificationPatch,
    _admin: AdminSessionDep,
    service: CVServiceDep,
    lang: LangQuery = DEFAULT_LANG,
) -> CertificationRead:
    return await service.update_certification(certification_id, payload, lang=lang)


@router.delete("/certifications/{certification_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_certification(
    certification_id: uuid.UUID,
    _admin: AdminSessionDep,
    service: CVServiceDep,
) -> None:
    await service.delete_certification(certification_id)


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


@router.post("/skills", response_model=SkillRead, status_code=status.HTTP_201_CREATED)
async def create_skill(
    payload: SkillCreate,
    _admin: AdminSessionDep,
    service: CVServiceDep,
) -> SkillRead:
    return await service.create_skill(payload)


@router.patch("/skills/{skill_id}", response_model=SkillRead)
async def update_skill(
    skill_id: uuid.UUID,
    payload: SkillPatch,
    _admin: AdminSessionDep,
    service: CVServiceDep,
) -> SkillRead:
    return await service.update_skill(skill_id, payload)


@router.delete("/skills/{skill_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_skill(
    skill_id: uuid.UUID,
    _admin: AdminSessionDep,
    service: CVServiceDep,
) -> None:
    await service.delete_skill(skill_id)


@router.get("/languages", response_model=list[LanguageRead])
async def list_languages(
    service: CVServiceDep,
    lang: LangQuery = DEFAULT_LANG,
) -> list[LanguageRead]:
    return await service.list_languages(lang=lang)


@router.post("/languages", response_model=LanguageRead, status_code=status.HTTP_201_CREATED)
async def create_language(
    payload: LanguageCreate,
    _admin: AdminSessionDep,
    service: CVServiceDep,
    lang: LangQuery = DEFAULT_LANG,
) -> LanguageRead:
    return await service.create_language(payload, lang=lang)


@router.patch("/languages/{language_id}", response_model=LanguageRead)
async def update_language(
    language_id: uuid.UUID,
    payload: LanguagePatch,
    _admin: AdminSessionDep,
    service: CVServiceDep,
    lang: LangQuery = DEFAULT_LANG,
) -> LanguageRead:
    return await service.update_language(language_id, payload, lang=lang)


@router.delete("/languages/{language_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_language(
    language_id: uuid.UUID,
    _admin: AdminSessionDep,
    service: CVServiceDep,
) -> None:
    await service.delete_language(language_id)


@router.get("/interests", response_model=list[InterestRead])
async def list_interests(
    service: CVServiceDep,
    lang: LangQuery = DEFAULT_LANG,
) -> list[InterestRead]:
    return await service.list_interests(lang=lang)


@router.post("/interests", response_model=InterestRead, status_code=status.HTTP_201_CREATED)
async def create_interest(
    payload: InterestCreate,
    _admin: AdminSessionDep,
    service: CVServiceDep,
    lang: LangQuery = DEFAULT_LANG,
) -> InterestRead:
    return await service.create_interest(payload, lang=lang)


@router.patch("/interests/{interest_id}", response_model=InterestRead)
async def update_interest(
    interest_id: uuid.UUID,
    payload: InterestPatch,
    _admin: AdminSessionDep,
    service: CVServiceDep,
    lang: LangQuery = DEFAULT_LANG,
) -> InterestRead:
    return await service.update_interest(interest_id, payload, lang=lang)


@router.delete("/interests/{interest_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_interest(
    interest_id: uuid.UUID,
    _admin: AdminSessionDep,
    service: CVServiceDep,
) -> None:
    await service.delete_interest(interest_id)
