"""Async SQLAlchemy repository for read-only CV queries."""

from typing import Protocol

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


class CVRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_profile(self) -> Profile | None:
        stmt = select(Profile).limit(1)
        return await self._session.scalar(stmt)

    async def list_experiences(self) -> list[Experience]:
        stmt = (
            select(Experience)
            .options(selectinload(Experience.skills))
            .order_by(Experience.display_order.asc(), Experience.start_date.desc())
        )
        return list((await self._session.scalars(stmt)).all())

    async def list_educations(self) -> list[Education]:
        stmt = select(Education).order_by(
            Education.display_order.asc(),
            Education.start_date.desc(),
        )
        return list((await self._session.scalars(stmt)).all())

    async def list_certifications(self) -> list[Certification]:
        stmt = select(Certification).order_by(
            Certification.display_order.asc(),
            Certification.issue_date.desc(),
        )
        return list((await self._session.scalars(stmt)).all())

    async def list_skills(
        self,
        *,
        category: SkillCategory | None = None,
        include_experience_only: bool = False,
    ) -> list[Skill]:
        stmt = select(Skill)
        if not include_experience_only:
            # Exclude experience-specific tags from the general skills catalog by default.
            stmt = stmt.where(
                func.coalesce(Skill.extra_metadata["experience_tag_only"].astext, "false") != "true"
            )
        if category is not None:
            stmt = stmt.where(Skill.category == str(category))

        stmt = stmt.order_by(Skill.display_order.asc(), Skill.name.asc())
        return list((await self._session.scalars(stmt)).all())

    async def list_languages(self) -> list[Language]:
        stmt = select(Language).order_by(Language.display_order.asc())
        return list((await self._session.scalars(stmt)).all())

    async def list_interests(self) -> list[Interest]:
        stmt = select(Interest).order_by(Interest.display_order.asc())
        return list((await self._session.scalars(stmt)).all())
