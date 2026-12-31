"""Async SQLAlchemy repository for Portfolio read and write queries."""

import uuid
from typing import Any, Protocol

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.modules.cv.models import Skill
from app.modules.portfolio.models import Project, ProjectSkill


class PortfolioRepositoryProtocol(Protocol):
    async def list_projects(self, *, skill_name: str | None = None) -> list[Project]: ...

    async def list_available_skills(self) -> list[Skill]: ...

    async def get_project_by_id(self, project_id: uuid.UUID) -> Project | None: ...

    async def get_project_by_slug(self, slug: str) -> Project | None: ...

    async def get_skills_by_ids(self, skill_ids: list[uuid.UUID]) -> list[Skill]: ...

    async def create_project(self, data: dict[str, Any], skills: list[Skill]) -> Project: ...

    async def update_project(
        self,
        project: Project,
        updates: dict[str, Any],
        skills: list[Skill] | None,
    ) -> Project: ...

    async def delete_project(self, project: Project) -> None: ...


class PortfolioRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def list_projects(self, *, skill_name: str | None = None) -> list[Project]:
        stmt = select(Project).options(selectinload(Project.skills))
        if skill_name:
            clean_skill = skill_name.strip().lower()
            stmt = stmt.where(Project.skills.any(func.lower(Skill.name) == clean_skill))
        stmt = stmt.order_by(Project.display_order.asc(), Project.created_at.desc())
        return list((await self._session.scalars(stmt)).all())

    async def list_available_skills(self) -> list[Skill]:
        used_skill_ids = select(ProjectSkill.skill_id).distinct()
        stmt = (
            select(Skill)
            .where(Skill.id.in_(used_skill_ids))
            .order_by(Skill.display_order.asc(), Skill.name.asc())
        )
        return list((await self._session.scalars(stmt)).all())

    async def get_project_by_id(self, project_id: uuid.UUID) -> Project | None:
        stmt = select(Project).options(selectinload(Project.skills)).where(Project.id == project_id)
        return await self._session.scalar(stmt)

    async def get_project_by_slug(self, slug: str) -> Project | None:
        stmt = select(Project).where(func.lower(Project.slug) == slug.lower())
        return await self._session.scalar(stmt)

    async def get_skills_by_ids(self, skill_ids: list[uuid.UUID]) -> list[Skill]:
        if not skill_ids:
            return []
        stmt = select(Skill).where(Skill.id.in_(skill_ids))
        return list((await self._session.scalars(stmt)).all())

    async def create_project(self, data: dict[str, Any], skills: list[Skill]) -> Project:
        project = Project(**data)
        project.skills = skills
        self._session.add(project)
        await self._session.commit()
        loaded = await self.get_project_by_id(project.id)
        return loaded if loaded is not None else project

    async def update_project(
        self,
        project: Project,
        updates: dict[str, Any],
        skills: list[Skill] | None,
    ) -> Project:
        for field, value in updates.items():
            setattr(project, field, value)
        if skills is not None:
            project.skills = skills
        await self._session.commit()
        loaded = await self.get_project_by_id(project.id)
        return loaded if loaded is not None else project

    async def delete_project(self, project: Project) -> None:
        await self._session.delete(project)
        await self._session.commit()
