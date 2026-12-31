"""Async SQLAlchemy repository for CV read and write queries."""

import uuid
from typing import Any, Protocol

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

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


class CVReadRepositoryProtocol(Protocol):
    async def get_profile(self) -> Profile | None: ...

    async def list_experiences(self) -> list[Experience]: ...

    async def list_educations(self) -> list[Education]: ...

    async def list_certifications(self) -> list[Certification]: ...

    async def list_skills(
        self,
        *,
        category: SkillCategory | None = None,
        include_experience_only: bool = False,
    ) -> list[Skill]: ...

    async def list_languages(self) -> list[Language]: ...

    async def list_interests(self) -> list[Interest]: ...


class CVRepositoryProtocol(CVReadRepositoryProtocol, Protocol):
    async def update_profile(self, profile: Profile, updates: dict[str, Any]) -> Profile: ...

    async def get_skills_by_ids(self, skill_ids: list[uuid.UUID]) -> list[Skill]: ...

    async def get_experience_by_id(self, experience_id: uuid.UUID) -> Experience | None: ...

    async def create_experience(
        self,
        data: dict[str, Any],
        skills: list[Skill],
    ) -> Experience: ...

    async def update_experience(
        self,
        experience: Experience,
        updates: dict[str, Any],
        skills: list[Skill] | None,
    ) -> Experience: ...

    async def delete_experience(self, experience: Experience) -> None: ...

    async def get_education_by_id(self, education_id: uuid.UUID) -> Education | None: ...

    async def create_education(self, data: dict[str, Any]) -> Education: ...

    async def update_education(
        self,
        education: Education,
        updates: dict[str, Any],
    ) -> Education: ...

    async def delete_education(self, education: Education) -> None: ...

    async def get_certification_by_id(
        self,
        certification_id: uuid.UUID,
    ) -> Certification | None: ...

    async def create_certification(self, data: dict[str, Any]) -> Certification: ...

    async def update_certification(
        self,
        certification: Certification,
        updates: dict[str, Any],
    ) -> Certification: ...

    async def delete_certification(self, certification: Certification) -> None: ...

    async def get_skill_by_id(self, skill_id: uuid.UUID) -> Skill | None: ...

    async def get_skill_by_name(self, name: str) -> Skill | None: ...

    async def create_skill(self, data: dict[str, Any]) -> Skill: ...

    async def update_skill(self, skill: Skill, updates: dict[str, Any]) -> Skill: ...

    async def delete_skill(self, skill: Skill) -> None: ...

    async def get_language_by_id(self, language_id: uuid.UUID) -> Language | None: ...

    async def create_language(self, data: dict[str, Any]) -> Language: ...

    async def update_language(
        self,
        language: Language,
        updates: dict[str, Any],
    ) -> Language: ...

    async def delete_language(self, language: Language) -> None: ...

    async def get_interest_by_id(self, interest_id: uuid.UUID) -> Interest | None: ...

    async def create_interest(self, data: dict[str, Any]) -> Interest: ...

    async def update_interest(
        self,
        interest: Interest,
        updates: dict[str, Any],
    ) -> Interest: ...

    async def delete_interest(self, interest: Interest) -> None: ...


class CVRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_profile(self) -> Profile | None:
        stmt = select(Profile).limit(1)
        return await self._session.scalar(stmt)

    async def update_profile(self, profile: Profile, updates: dict[str, Any]) -> Profile:
        for field, value in updates.items():
            setattr(profile, field, value)
        await self._session.commit()
        await self._session.refresh(profile)
        return profile

    async def list_experiences(self) -> list[Experience]:
        stmt = (
            select(Experience)
            .options(selectinload(Experience.skills))
            .order_by(Experience.display_order.asc(), Experience.start_date.desc())
        )
        return list((await self._session.scalars(stmt)).all())

    async def get_experience_by_id(self, experience_id: uuid.UUID) -> Experience | None:
        stmt = (
            select(Experience)
            .options(selectinload(Experience.skills))
            .where(Experience.id == experience_id)
        )
        return await self._session.scalar(stmt)

    async def create_experience(
        self,
        data: dict[str, Any],
        skills: list[Skill],
    ) -> Experience:
        experience = Experience(**data)
        experience.skills = skills
        self._session.add(experience)
        await self._session.commit()
        loaded = await self.get_experience_by_id(experience.id)
        return loaded if loaded is not None else experience

    async def update_experience(
        self,
        experience: Experience,
        updates: dict[str, Any],
        skills: list[Skill] | None,
    ) -> Experience:
        for field, value in updates.items():
            setattr(experience, field, value)
        if skills is not None:
            experience.skills = skills
        await self._session.commit()
        loaded = await self.get_experience_by_id(experience.id)
        return loaded if loaded is not None else experience

    async def delete_experience(self, experience: Experience) -> None:
        await self._session.delete(experience)
        await self._session.commit()

    async def list_educations(self) -> list[Education]:
        stmt = select(Education).order_by(
            Education.display_order.asc(),
            Education.start_date.desc(),
        )
        return list((await self._session.scalars(stmt)).all())

    async def get_education_by_id(self, education_id: uuid.UUID) -> Education | None:
        return await self._session.get(Education, education_id)

    async def create_education(self, data: dict[str, Any]) -> Education:
        education = Education(**data)
        self._session.add(education)
        await self._session.commit()
        await self._session.refresh(education)
        return education

    async def update_education(
        self,
        education: Education,
        updates: dict[str, Any],
    ) -> Education:
        for field, value in updates.items():
            setattr(education, field, value)
        await self._session.commit()
        await self._session.refresh(education)
        return education

    async def delete_education(self, education: Education) -> None:
        await self._session.delete(education)
        await self._session.commit()

    async def list_certifications(self) -> list[Certification]:
        stmt = select(Certification).order_by(
            Certification.display_order.asc(),
            Certification.issue_date.desc(),
        )
        return list((await self._session.scalars(stmt)).all())

    async def get_certification_by_id(
        self,
        certification_id: uuid.UUID,
    ) -> Certification | None:
        return await self._session.get(Certification, certification_id)

    async def create_certification(self, data: dict[str, Any]) -> Certification:
        certification = Certification(**data)
        self._session.add(certification)
        await self._session.commit()
        await self._session.refresh(certification)
        return certification

    async def update_certification(
        self,
        certification: Certification,
        updates: dict[str, Any],
    ) -> Certification:
        for field, value in updates.items():
            setattr(certification, field, value)
        await self._session.commit()
        await self._session.refresh(certification)
        return certification

    async def delete_certification(self, certification: Certification) -> None:
        await self._session.delete(certification)
        await self._session.commit()

    async def list_skills(
        self,
        *,
        category: SkillCategory | None = None,
        include_experience_only: bool = False,
    ) -> list[Skill]:
        stmt = select(Skill)
        if not include_experience_only:
            # Exclude experience-only and project-only tags from the general CV skills catalog.
            stmt = stmt.where(
                func.coalesce(Skill.extra_metadata["experience_tag_only"].astext, "false")
                != "true",
                func.coalesce(Skill.extra_metadata["project_tag_only"].astext, "false") != "true",
            )
        if category is not None:
            stmt = stmt.where(Skill.category == str(category))

        stmt = stmt.order_by(Skill.display_order.asc(), Skill.name.asc())
        return list((await self._session.scalars(stmt)).all())

    async def get_skills_by_ids(self, skill_ids: list[uuid.UUID]) -> list[Skill]:
        if not skill_ids:
            return []
        stmt = select(Skill).where(Skill.id.in_(skill_ids))
        return list((await self._session.scalars(stmt)).all())

    async def get_skill_by_id(self, skill_id: uuid.UUID) -> Skill | None:
        return await self._session.get(Skill, skill_id)

    async def get_skill_by_name(self, name: str) -> Skill | None:
        stmt = select(Skill).where(func.lower(Skill.name) == name.lower())
        return await self._session.scalar(stmt)

    async def create_skill(self, data: dict[str, Any]) -> Skill:
        skill = Skill(**data)
        self._session.add(skill)
        await self._session.commit()
        await self._session.refresh(skill)
        return skill

    async def update_skill(self, skill: Skill, updates: dict[str, Any]) -> Skill:
        for field, value in updates.items():
            setattr(skill, field, value)
        await self._session.commit()
        await self._session.refresh(skill)
        return skill

    async def delete_skill(self, skill: Skill) -> None:
        await self._session.delete(skill)
        await self._session.commit()

    async def list_languages(self) -> list[Language]:
        stmt = select(Language).order_by(Language.display_order.asc())
        return list((await self._session.scalars(stmt)).all())

    async def get_language_by_id(self, language_id: uuid.UUID) -> Language | None:
        return await self._session.get(Language, language_id)

    async def create_language(self, data: dict[str, Any]) -> Language:
        language = Language(**data)
        self._session.add(language)
        await self._session.commit()
        await self._session.refresh(language)
        return language

    async def update_language(
        self,
        language: Language,
        updates: dict[str, Any],
    ) -> Language:
        for field, value in updates.items():
            setattr(language, field, value)
        await self._session.commit()
        await self._session.refresh(language)
        return language

    async def delete_language(self, language: Language) -> None:
        await self._session.delete(language)
        await self._session.commit()

    async def list_interests(self) -> list[Interest]:
        stmt = select(Interest).order_by(Interest.display_order.asc())
        return list((await self._session.scalars(stmt)).all())

    async def get_interest_by_id(self, interest_id: uuid.UUID) -> Interest | None:
        return await self._session.get(Interest, interest_id)

    async def create_interest(self, data: dict[str, Any]) -> Interest:
        interest = Interest(**data)
        self._session.add(interest)
        await self._session.commit()
        await self._session.refresh(interest)
        return interest

    async def update_interest(
        self,
        interest: Interest,
        updates: dict[str, Any],
    ) -> Interest:
        for field, value in updates.items():
            setattr(interest, field, value)
        await self._session.commit()
        await self._session.refresh(interest)
        return interest

    async def delete_interest(self, interest: Interest) -> None:
        await self._session.delete(interest)
        await self._session.commit()
