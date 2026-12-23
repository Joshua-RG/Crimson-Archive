"""Business logic service for public CV read operations."""

from app.core.exceptions import ResourceNotFoundError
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
from app.modules.cv.repository import CVReadRepositoryProtocol
from app.modules.cv.schemas import (
    CertificationRead,
    CVAggregateRead,
    EducationRead,
    ExperienceRead,
    GroupedSkillsRead,
    InterestRead,
    LanguageRead,
    ProfileRead,
    SkillRead,
    SocialLinkRead,
)
from app.shared.types import (
    DEFAULT_LANG,
    SupportedLang,
    resolve_localized_text,
    resolve_optional_localized_text,
)


class CVService:
    def __init__(self, repository: CVReadRepositoryProtocol) -> None:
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

    async def list_experiences(self, lang: SupportedLang = DEFAULT_LANG) -> list[ExperienceRead]:
        rows = await self._repository.list_experiences()
        return [self._to_experience_read(row, lang=lang) for row in rows]

    async def list_educations(self, lang: SupportedLang = DEFAULT_LANG) -> list[EducationRead]:
        rows = await self._repository.list_educations()
        return [self._to_education_read(row, lang=lang) for row in rows]

    async def list_certifications(
        self,
        lang: SupportedLang = DEFAULT_LANG,
    ) -> list[CertificationRead]:
        rows = await self._repository.list_certifications()
        return [self._to_certification_read(row, lang=lang) for row in rows]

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

    async def list_languages(self, lang: SupportedLang = DEFAULT_LANG) -> list[LanguageRead]:
        rows = await self._repository.list_languages()
        return [self._to_language_read(row, lang=lang) for row in rows]

    async def list_interests(self, lang: SupportedLang = DEFAULT_LANG) -> list[InterestRead]:
        rows = await self._repository.list_interests()
        return [self._to_interest_read(row, lang=lang) for row in rows]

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
