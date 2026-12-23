"""Business logic service for CV read and admin write operations."""

import uuid
from typing import Any

from app.core.exceptions import BadRequestError, ConflictError, ResourceNotFoundError
from app.modules.cv.models import (
    Certification,
    Education,
    Experience,
    Interest,
    Language,
    Profile,
    Skill,
    SkillCategory,
)
from app.modules.cv.repository import CVRepositoryProtocol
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
    GroupedSkillsRead,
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
    SocialLinkRead,
)
from app.shared.types import (
    DEFAULT_LANG,
    LocalizedText,
    LocalizedTextDict,
    SupportedLang,
    localized_text,
    resolve_localized_text,
    resolve_optional_localized_text,
)


def _dump_localized(value: LocalizedText) -> LocalizedTextDict:
    return localized_text(es=value.es, en=value.en)


def _dump_optional_localized(value: LocalizedText | None) -> LocalizedTextDict | None:
    if value is None:
        return None
    return _dump_localized(value)


class CVService:
    def __init__(self, repository: CVRepositoryProtocol) -> None:
        self._repository = repository

    async def get_full_cv(self, lang: SupportedLang = DEFAULT_LANG) -> CVAggregateRead:
        profile = await self.get_profile(lang=lang)
        experiences = await self.list_experiences(lang=lang)
        educations = await self.list_educations(lang=lang)
        certifications = await self.list_certifications(lang=lang)
        skills = await self.list_skills(include_experience_only=False)
        languages = await self.list_languages(lang=lang)
        interests = await self.list_interests(lang=lang)

        return CVAggregateRead(
            lang=lang,
            profile=profile,
            experiences=experiences,
            educations=educations,
            certifications=certifications,
            skills=self._group_skills(skills),
            languages=languages,
            interests=interests,
        )

    async def get_profile(self, lang: SupportedLang = DEFAULT_LANG) -> ProfileRead:
        profile = await self._repository.get_profile()
        if profile is None:
            raise ResourceNotFoundError("El perfil del CV no existe.")
        return self._to_profile_read(profile, lang=lang)

    async def update_profile(
        self,
        payload: ProfilePatch,
        *,
        lang: SupportedLang = DEFAULT_LANG,
    ) -> ProfileRead:
        profile = await self._repository.get_profile()
        if profile is None:
            raise ResourceNotFoundError("El perfil del CV no existe.")

        updates: dict[str, Any] = payload.model_dump(exclude_unset=True)
        for field in ("headline", "bio_professional", "availability_label"):
            if field in updates:
                value = getattr(payload, field)
                if value is None:
                    raise BadRequestError(f"El campo {field} no puede ser nulo.")
                updates[field] = _dump_localized(value)
        if "bio_personal" in updates:
            updates["bio_personal"] = _dump_optional_localized(payload.bio_personal)
        if "social_links" in updates and payload.social_links is not None:
            updates["social_links"] = [link.model_dump() for link in payload.social_links]

        updated = await self._repository.update_profile(profile, updates)
        return self._to_profile_read(updated, lang=lang)

    async def list_experiences(self, lang: SupportedLang = DEFAULT_LANG) -> list[ExperienceRead]:
        rows = await self._repository.list_experiences()
        return [self._to_experience_read(row, lang=lang) for row in rows]

    async def create_experience(
        self,
        payload: ExperienceCreate,
        *,
        lang: SupportedLang = DEFAULT_LANG,
    ) -> ExperienceRead:
        skills = await self._resolve_skill_ids(payload.skill_ids)
        data: dict[str, Any] = {
            "company": payload.company,
            "company_logo_url": payload.company_logo_url,
            "role": _dump_localized(payload.role),
            "start_date": payload.start_date,
            "end_date": payload.end_date,
            "is_current": payload.is_current,
            "location": payload.location,
            "achievements": [_dump_localized(item) for item in payload.achievements],
            "display_order": payload.display_order,
            "extra_metadata": payload.extra_metadata,
        }
        created = await self._repository.create_experience(data, skills)
        return self._to_experience_read(created, lang=lang)

    async def update_experience(
        self,
        experience_id: uuid.UUID,
        payload: ExperiencePatch,
        *,
        lang: SupportedLang = DEFAULT_LANG,
    ) -> ExperienceRead:
        experience = await self._repository.get_experience_by_id(experience_id)
        if experience is None:
            raise ResourceNotFoundError("La experiencia solicitada no existe.")

        updates: dict[str, Any] = payload.model_dump(exclude_unset=True)
        skills: list[Skill] | None = None
        if "skill_ids" in updates:
            updates.pop("skill_ids")
            if payload.skill_ids is not None:
                skills = await self._resolve_skill_ids(payload.skill_ids)
        if "role" in updates:
            if payload.role is None:
                raise BadRequestError("El campo role no puede ser nulo.")
            updates["role"] = _dump_localized(payload.role)
        if "achievements" in updates and payload.achievements is not None:
            updates["achievements"] = [_dump_localized(item) for item in payload.achievements]

        updated = await self._repository.update_experience(experience, updates, skills)
        return self._to_experience_read(updated, lang=lang)

    async def delete_experience(self, experience_id: uuid.UUID) -> None:
        experience = await self._repository.get_experience_by_id(experience_id)
        if experience is None:
            raise ResourceNotFoundError("La experiencia solicitada no existe.")
        await self._repository.delete_experience(experience)

    async def list_educations(self, lang: SupportedLang = DEFAULT_LANG) -> list[EducationRead]:
        rows = await self._repository.list_educations()
        return [self._to_education_read(row, lang=lang) for row in rows]

    async def create_education(
        self,
        payload: EducationCreate,
        *,
        lang: SupportedLang = DEFAULT_LANG,
    ) -> EducationRead:
        data: dict[str, Any] = {
            "institution": payload.institution,
            "institution_logo_url": payload.institution_logo_url,
            "degree": _dump_localized(payload.degree),
            "start_date": payload.start_date,
            "end_date": payload.end_date,
            "location": payload.location,
            "description": _dump_optional_localized(payload.description),
            "display_order": payload.display_order,
            "extra_metadata": payload.extra_metadata,
        }
        created = await self._repository.create_education(data)
        return self._to_education_read(created, lang=lang)

    async def update_education(
        self,
        education_id: uuid.UUID,
        payload: EducationPatch,
        *,
        lang: SupportedLang = DEFAULT_LANG,
    ) -> EducationRead:
        education = await self._repository.get_education_by_id(education_id)
        if education is None:
            raise ResourceNotFoundError("El registro de educación solicitado no existe.")

        updates: dict[str, Any] = payload.model_dump(exclude_unset=True)
        if "degree" in updates:
            if payload.degree is None:
                raise BadRequestError("El campo degree no puede ser nulo.")
            updates["degree"] = _dump_localized(payload.degree)
        if "description" in updates:
            updates["description"] = _dump_optional_localized(payload.description)

        updated = await self._repository.update_education(education, updates)
        return self._to_education_read(updated, lang=lang)

    async def delete_education(self, education_id: uuid.UUID) -> None:
        education = await self._repository.get_education_by_id(education_id)
        if education is None:
            raise ResourceNotFoundError("El registro de educación solicitado no existe.")
        await self._repository.delete_education(education)

    async def list_certifications(
        self,
        lang: SupportedLang = DEFAULT_LANG,
    ) -> list[CertificationRead]:
        rows = await self._repository.list_certifications()
        return [self._to_certification_read(row, lang=lang) for row in rows]

    async def create_certification(
        self,
        payload: CertificationCreate,
        *,
        lang: SupportedLang = DEFAULT_LANG,
    ) -> CertificationRead:
        data: dict[str, Any] = {
            "name": _dump_localized(payload.name),
            "issuer": payload.issuer,
            "issuer_logo_url": payload.issuer_logo_url,
            "issue_date": payload.issue_date,
            "distinction": _dump_optional_localized(payload.distinction),
            "credential_url": payload.credential_url,
            "certificate_image_url": payload.certificate_image_url,
            "display_order": payload.display_order,
            "extra_metadata": payload.extra_metadata,
        }
        created = await self._repository.create_certification(data)
        return self._to_certification_read(created, lang=lang)

    async def update_certification(
        self,
        certification_id: uuid.UUID,
        payload: CertificationPatch,
        *,
        lang: SupportedLang = DEFAULT_LANG,
    ) -> CertificationRead:
        certification = await self._repository.get_certification_by_id(certification_id)
        if certification is None:
            raise ResourceNotFoundError("La certificación solicitada no existe.")

        updates: dict[str, Any] = payload.model_dump(exclude_unset=True)
        if "name" in updates:
            if payload.name is None:
                raise BadRequestError("El campo name no puede ser nulo.")
            updates["name"] = _dump_localized(payload.name)
        if "distinction" in updates:
            updates["distinction"] = _dump_optional_localized(payload.distinction)

        updated = await self._repository.update_certification(certification, updates)
        return self._to_certification_read(updated, lang=lang)

    async def delete_certification(self, certification_id: uuid.UUID) -> None:
        certification = await self._repository.get_certification_by_id(certification_id)
        if certification is None:
            raise ResourceNotFoundError("La certificación solicitada no existe.")
        await self._repository.delete_certification(certification)

    async def list_skills(
        self,
        *,
        category: SkillCategory | None = None,
        include_experience_only: bool = False,
    ) -> list[SkillRead]:
        rows = await self._repository.list_skills(
            category=category,
            include_experience_only=include_experience_only,
        )
        return [self._to_skill_read(row) for row in rows]

    async def create_skill(self, payload: SkillCreate) -> SkillRead:
        existing = await self._repository.get_skill_by_name(payload.name)
        if existing is not None:
            raise ConflictError("Ya existe una habilidad con ese nombre.")
        data: dict[str, Any] = {
            "name": payload.name,
            "category": str(payload.category),
            "display_order": payload.display_order,
            "extra_metadata": payload.extra_metadata,
        }
        created = await self._repository.create_skill(data)
        return self._to_skill_read(created)

    async def update_skill(self, skill_id: uuid.UUID, payload: SkillPatch) -> SkillRead:
        skill = await self._repository.get_skill_by_id(skill_id)
        if skill is None:
            raise ResourceNotFoundError("La habilidad solicitada no existe.")

        updates: dict[str, Any] = payload.model_dump(exclude_unset=True)
        if "name" in updates and payload.name is not None:
            existing = await self._repository.get_skill_by_name(payload.name)
            if existing is not None and existing.id != skill.id:
                raise ConflictError("Ya existe una habilidad con ese nombre.")
        if "category" in updates and payload.category is not None:
            updates["category"] = str(payload.category)

        updated = await self._repository.update_skill(skill, updates)
        return self._to_skill_read(updated)

    async def delete_skill(self, skill_id: uuid.UUID) -> None:
        skill = await self._repository.get_skill_by_id(skill_id)
        if skill is None:
            raise ResourceNotFoundError("La habilidad solicitada no existe.")
        await self._repository.delete_skill(skill)

    async def list_languages(self, lang: SupportedLang = DEFAULT_LANG) -> list[LanguageRead]:
        rows = await self._repository.list_languages()
        return [self._to_language_read(row, lang=lang) for row in rows]

    async def create_language(
        self,
        payload: LanguageCreate,
        *,
        lang: SupportedLang = DEFAULT_LANG,
    ) -> LanguageRead:
        data: dict[str, Any] = {
            "name": _dump_localized(payload.name),
            "level": _dump_localized(payload.level),
            "certification": payload.certification,
            "display_order": payload.display_order,
        }
        created = await self._repository.create_language(data)
        return self._to_language_read(created, lang=lang)

    async def update_language(
        self,
        language_id: uuid.UUID,
        payload: LanguagePatch,
        *,
        lang: SupportedLang = DEFAULT_LANG,
    ) -> LanguageRead:
        language = await self._repository.get_language_by_id(language_id)
        if language is None:
            raise ResourceNotFoundError("El idioma solicitado no existe.")

        updates: dict[str, Any] = payload.model_dump(exclude_unset=True)
        for field in ("name", "level"):
            if field in updates:
                value = getattr(payload, field)
                if value is None:
                    raise BadRequestError(f"El campo {field} no puede ser nulo.")
                updates[field] = _dump_localized(value)

        updated = await self._repository.update_language(language, updates)
        return self._to_language_read(updated, lang=lang)

    async def delete_language(self, language_id: uuid.UUID) -> None:
        language = await self._repository.get_language_by_id(language_id)
        if language is None:
            raise ResourceNotFoundError("El idioma solicitado no existe.")
        await self._repository.delete_language(language)

    async def list_interests(self, lang: SupportedLang = DEFAULT_LANG) -> list[InterestRead]:
        rows = await self._repository.list_interests()
        return [self._to_interest_read(row, lang=lang) for row in rows]

    async def create_interest(
        self,
        payload: InterestCreate,
        *,
        lang: SupportedLang = DEFAULT_LANG,
    ) -> InterestRead:
        data: dict[str, Any] = {
            "title": _dump_localized(payload.title),
            "description": _dump_localized(payload.description),
            "icon_key": payload.icon_key,
            "image_url": payload.image_url,
            "link_url": payload.link_url,
            "display_order": payload.display_order,
            "extra_metadata": payload.extra_metadata,
        }
        created = await self._repository.create_interest(data)
        return self._to_interest_read(created, lang=lang)

    async def update_interest(
        self,
        interest_id: uuid.UUID,
        payload: InterestPatch,
        *,
        lang: SupportedLang = DEFAULT_LANG,
    ) -> InterestRead:
        interest = await self._repository.get_interest_by_id(interest_id)
        if interest is None:
            raise ResourceNotFoundError("El interés solicitado no existe.")

        updates: dict[str, Any] = payload.model_dump(exclude_unset=True)
        for field in ("title", "description"):
            if field in updates:
                value = getattr(payload, field)
                if value is None:
                    raise BadRequestError(f"El campo {field} no puede ser nulo.")
                updates[field] = _dump_localized(value)

        updated = await self._repository.update_interest(interest, updates)
        return self._to_interest_read(updated, lang=lang)

    async def delete_interest(self, interest_id: uuid.UUID) -> None:
        interest = await self._repository.get_interest_by_id(interest_id)
        if interest is None:
            raise ResourceNotFoundError("El interés solicitado no existe.")
        await self._repository.delete_interest(interest)

    async def _resolve_skill_ids(self, skill_ids: list[uuid.UUID]) -> list[Skill]:
        unique_ids = list(dict.fromkeys(skill_ids))
        if not unique_ids:
            return []
        skills = await self._repository.get_skills_by_ids(unique_ids)
        found_ids = {skill.id for skill in skills}
        missing = [str(skill_id) for skill_id in unique_ids if skill_id not in found_ids]
        if missing:
            raise BadRequestError(
                "Una o más habilidades indicadas no existen.",
                details={"missing_skill_ids": missing},
            )
        return skills

    @staticmethod
    def _to_skill_read(skill: Skill) -> SkillRead:
        return SkillRead(
            id=skill.id,
            name=skill.name,
            category=SkillCategory(skill.category),
            display_order=skill.display_order,
            extra_metadata=skill.extra_metadata,
        )

    @staticmethod
    def _group_skills(skills: list[SkillRead]) -> GroupedSkillsRead:
        grouped: dict[SkillCategory, list[SkillRead]] = {category: [] for category in SkillCategory}
        for skill in skills:
            grouped[skill.category].append(skill)

        return GroupedSkillsRead(
            language=grouped[SkillCategory.LANGUAGE],
            framework=grouped[SkillCategory.FRAMEWORK],
            database=grouped[SkillCategory.DATABASE],
            tool_cloud=grouped[SkillCategory.TOOL_CLOUD],
            soft_skill=grouped[SkillCategory.SOFT_SKILL],
        )

    @staticmethod
    def _to_profile_read(profile: Profile, *, lang: SupportedLang) -> ProfileRead:
        return ProfileRead(
            id=profile.id,
            full_name=profile.full_name,
            headline=resolve_localized_text(profile.headline, lang=lang),
            bio_professional=resolve_localized_text(profile.bio_professional, lang=lang),
            bio_personal=resolve_optional_localized_text(profile.bio_personal, lang=lang),
            avatar_url=profile.avatar_url,
            cv_pdf_url=profile.cv_pdf_url,
            is_available=profile.is_available,
            availability_label=resolve_localized_text(profile.availability_label, lang=lang),
            email=profile.email,
            phone=profile.phone,
            location=profile.location,
            social_links=[SocialLinkRead(**link) for link in profile.social_links],
            extra_metadata=profile.extra_metadata,
        )

    def _to_experience_read(
        self,
        experience: Experience,
        *,
        lang: SupportedLang,
    ) -> ExperienceRead:
        sorted_skills = sorted(
            experience.skills,
            key=lambda skill: (skill.display_order, skill.name.lower()),
        )
        return ExperienceRead(
            id=experience.id,
            company=experience.company,
            company_logo_url=experience.company_logo_url,
            role=resolve_localized_text(experience.role, lang=lang),
            start_date=experience.start_date,
            end_date=experience.end_date,
            is_current=experience.is_current,
            location=experience.location,
            achievements=[
                resolve_localized_text(item, lang=lang) for item in experience.achievements
            ],
            skills=[self._to_skill_read(skill) for skill in sorted_skills],
            display_order=experience.display_order,
            extra_metadata=experience.extra_metadata,
        )

    @staticmethod
    def _to_education_read(education: Education, *, lang: SupportedLang) -> EducationRead:
        return EducationRead(
            id=education.id,
            institution=education.institution,
            institution_logo_url=education.institution_logo_url,
            degree=resolve_localized_text(education.degree, lang=lang),
            start_date=education.start_date,
            end_date=education.end_date,
            location=education.location,
            description=resolve_optional_localized_text(education.description, lang=lang),
            display_order=education.display_order,
            extra_metadata=education.extra_metadata,
        )

    @staticmethod
    def _to_certification_read(
        certification: Certification,
        *,
        lang: SupportedLang,
    ) -> CertificationRead:
        return CertificationRead(
            id=certification.id,
            name=resolve_localized_text(certification.name, lang=lang),
            issuer=certification.issuer,
            issuer_logo_url=certification.issuer_logo_url,
            issue_date=certification.issue_date,
            distinction=resolve_optional_localized_text(certification.distinction, lang=lang),
            credential_url=certification.credential_url,
            certificate_image_url=certification.certificate_image_url,
            display_order=certification.display_order,
            extra_metadata=certification.extra_metadata,
        )

    @staticmethod
    def _to_language_read(language: Language, *, lang: SupportedLang) -> LanguageRead:
        return LanguageRead(
            id=language.id,
            name=resolve_localized_text(language.name, lang=lang),
            level=resolve_localized_text(language.level, lang=lang),
            certification=language.certification,
            display_order=language.display_order,
        )

    @staticmethod
    def _to_interest_read(interest: Interest, *, lang: SupportedLang) -> InterestRead:
        return InterestRead(
            id=interest.id,
            title=resolve_localized_text(interest.title, lang=lang),
            description=resolve_localized_text(interest.description, lang=lang),
            icon_key=interest.icon_key,
            image_url=interest.image_url,
            link_url=interest.link_url,
            display_order=interest.display_order,
            extra_metadata=interest.extra_metadata,
        )
