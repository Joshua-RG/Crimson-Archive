"""Business logic service for Portfolio read and admin write operations."""

import re
import unicodedata
import uuid
from typing import Any

from app.core.exceptions import BadRequestError, ConflictError, ResourceNotFoundError
from app.modules.cv.models import Skill, SkillCategory
from app.modules.cv.schemas import SkillRead
from app.modules.portfolio.models import MediaItemType, Project
from app.modules.portfolio.repository import PortfolioRepositoryProtocol
from app.modules.portfolio.schemas import (
    MediaItemInput,
    MediaItemRead,
    PortfolioAggregateRead,
    ProjectCreate,
    ProjectPatch,
    ProjectRead,
    build_youtube_embed_url,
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

SLUG_SANITIZE_PATTERN = re.compile(r"[^a-z0-9]+")


def _slugify(value: str) -> str:
    normalized = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode("ascii")
    slug = SLUG_SANITIZE_PATTERN.sub("-", normalized.lower()).strip("-")
    return slug[:120]


def _dump_localized(value: LocalizedText) -> LocalizedTextDict:
    return localized_text(es=value.es, en=value.en)


def _dump_media_items(items: list[MediaItemInput]) -> list[dict[str, Any]]:
    serialized: list[dict[str, Any]] = []
    for index, item in enumerate(items):
        entry: dict[str, Any] = {
            "id": item.id.strip() if item.id and item.id.strip() else uuid.uuid4().hex[:12],
            "type": str(item.type),
            "url": item.url,
            "caption": _dump_localized(item.caption) if item.caption is not None else None,
            "order": item.order if item.order > 0 else index + 1,
            "metadata": item.metadata,
        }
        serialized.append(entry)
    return serialized


class PortfolioService:
    def __init__(self, repository: PortfolioRepositoryProtocol) -> None:
        self._repository = repository

    async def get_portfolio(
        self,
        *,
        lang: SupportedLang = DEFAULT_LANG,
        skill_name: str | None = None,
    ) -> PortfolioAggregateRead:
        projects = await self._repository.list_projects(skill_name=skill_name)
        available_skills = await self._repository.list_available_skills()
        return PortfolioAggregateRead(
            lang=lang,
            projects=[self._to_project_read(project, lang=lang) for project in projects],
            available_skills=[self._to_skill_read(skill) for skill in available_skills],
        )

    async def get_project(
        self,
        project_id: uuid.UUID,
        *,
        lang: SupportedLang = DEFAULT_LANG,
    ) -> ProjectRead:
        project = await self._repository.get_project_by_id(project_id)
        if project is None:
            raise ResourceNotFoundError("El proyecto solicitado no existe.")
        return self._to_project_read(project, lang=lang)

    async def create_project(
        self,
        payload: ProjectCreate,
        *,
        lang: SupportedLang = DEFAULT_LANG,
    ) -> ProjectRead:
        raw_slug = payload.slug if payload.slug else payload.title.es
        slug = _slugify(raw_slug)
        if not slug:
            raise BadRequestError("No se pudo generar un slug válido para el proyecto.")

        existing = await self._repository.get_project_by_slug(slug)
        if existing is not None:
            raise ConflictError("Ya existe un proyecto con ese slug.")

        skills = await self._resolve_skill_ids(payload.skill_ids)
        data: dict[str, Any] = {
            "slug": slug,
            "title": _dump_localized(payload.title),
            "subtitle": _dump_localized(payload.subtitle),
            "description": _dump_localized(payload.description),
            "highlights": [_dump_localized(item) for item in payload.highlights],
            "github_url": payload.github_url.strip() if payload.github_url else None,
            "media_items": _dump_media_items(payload.media_items),
            "is_featured": payload.is_featured,
            "display_order": payload.display_order,
            "extra_metadata": payload.extra_metadata,
        }
        created = await self._repository.create_project(data, skills)
        return self._to_project_read(created, lang=lang)

    async def update_project(
        self,
        project_id: uuid.UUID,
        payload: ProjectPatch,
        *,
        lang: SupportedLang = DEFAULT_LANG,
    ) -> ProjectRead:
        project = await self._repository.get_project_by_id(project_id)
        if project is None:
            raise ResourceNotFoundError("El proyecto solicitado no existe.")

        updates: dict[str, Any] = payload.model_dump(exclude_unset=True)
        skills: list[Skill] | None = None

        if "skill_ids" in updates:
            updates.pop("skill_ids")
            if payload.skill_ids is not None:
                skills = await self._resolve_skill_ids(payload.skill_ids)

        if "slug" in updates:
            if payload.slug is None:
                raise BadRequestError("El campo slug no puede ser nulo.")
            slug = _slugify(payload.slug)
            if not slug:
                raise BadRequestError("El slug indicado no es válido.")
            existing = await self._repository.get_project_by_slug(slug)
            if existing is not None and existing.id != project.id:
                raise ConflictError("Ya existe un proyecto con ese slug.")
            updates["slug"] = slug

        for field in ("title", "subtitle", "description"):
            if field in updates:
                value = getattr(payload, field)
                if value is None:
                    raise BadRequestError(f"El campo {field} no puede ser nulo.")
                updates[field] = _dump_localized(value)

        if "highlights" in updates and payload.highlights is not None:
            updates["highlights"] = [_dump_localized(item) for item in payload.highlights]

        if "github_url" in updates:
            updates["github_url"] = payload.github_url.strip() if payload.github_url else None

        if "media_items" in updates and payload.media_items is not None:
            updates["media_items"] = _dump_media_items(payload.media_items)

        updated = await self._repository.update_project(project, updates, skills)
        return self._to_project_read(updated, lang=lang)

    async def delete_project(self, project_id: uuid.UUID) -> None:
        project = await self._repository.get_project_by_id(project_id)
        if project is None:
            raise ResourceNotFoundError("El proyecto solicitado no existe.")
        await self._repository.delete_project(project)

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
    def _to_media_item_read(raw: dict[str, Any], *, lang: SupportedLang) -> MediaItemRead:
        media_type = MediaItemType(raw["type"])
        url = str(raw["url"])
        embed_url = build_youtube_embed_url(url) if media_type == MediaItemType.YOUTUBE else None
        raw_caption = raw.get("caption")
        caption = (
            resolve_optional_localized_text(raw_caption, lang=lang)
            if isinstance(raw_caption, dict)
            else None
        )
        return MediaItemRead(
            id=str(raw.get("id", "")),
            type=media_type,
            url=url,
            embed_url=embed_url,
            caption=caption,
            order=int(raw.get("order", 0)),
            metadata=raw.get("metadata") if isinstance(raw.get("metadata"), dict) else {},
        )

    def _to_project_read(self, project: Project, *, lang: SupportedLang) -> ProjectRead:
        sorted_skills = sorted(
            project.skills,
            key=lambda skill: (skill.display_order, skill.name.lower()),
        )
        parsed_media = [
            self._to_media_item_read(item, lang=lang)
            for item in project.media_items
            if isinstance(item, dict) and "type" in item and "url" in item
        ]
        parsed_media.sort(key=lambda item: item.order)

        return ProjectRead(
            id=project.id,
            slug=project.slug,
            title=resolve_localized_text(project.title, lang=lang),
            subtitle=resolve_localized_text(project.subtitle, lang=lang),
            description=resolve_localized_text(project.description, lang=lang),
            highlights=[resolve_localized_text(item, lang=lang) for item in project.highlights],
            github_url=project.github_url,
            media_items=parsed_media,
            skills=[self._to_skill_read(skill) for skill in sorted_skills],
            is_featured=project.is_featured,
            display_order=project.display_order,
            extra_metadata=project.extra_metadata,
        )
