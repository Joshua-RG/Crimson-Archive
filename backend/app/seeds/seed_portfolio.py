"""Idempotent seed script for initial Crimson Archive Portfolio projects."""

import asyncio
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_engine, get_session_factory
from app.modules.cv.models import Skill, SkillCategory
from app.modules.portfolio.models import Project, ProjectSkill
from app.shared.types import localized_text

PORTFOLIO_EXTRA_SKILLS: list[dict[str, Any]] = [
    {
        "name": "PyTorch",
        "category": SkillCategory.FRAMEWORK,
        "display_order": 20,
        "extra_metadata": {"project_tag_only": True},
    },
    {
        "name": "YOLO",
        "category": SkillCategory.FRAMEWORK,
        "display_order": 21,
        "extra_metadata": {"project_tag_only": True},
    },
    {
        "name": "Vision Transformers",
        "category": SkillCategory.FRAMEWORK,
        "display_order": 22,
        "extra_metadata": {"project_tag_only": True},
    },
    {
        "name": "WebSockets",
        "category": SkillCategory.TOOL_CLOUD,
        "display_order": 23,
        "extra_metadata": {"project_tag_only": True},
    },
    {
        "name": "PySide6",
        "category": SkillCategory.FRAMEWORK,
        "display_order": 24,
        "extra_metadata": {"project_tag_only": True},
    },
    {
        "name": "NumPy",
        "category": SkillCategory.FRAMEWORK,
        "display_order": 25,
        "extra_metadata": {"project_tag_only": True},
    },
    {
        "name": "PortAudio",
        "category": SkillCategory.TOOL_CLOUD,
        "display_order": 26,
        "extra_metadata": {"project_tag_only": True},
    },
    {
        "name": "PyInstaller",
        "category": SkillCategory.TOOL_CLOUD,
        "display_order": 27,
        "extra_metadata": {"project_tag_only": True},
    },
]

PROJECTS_DATA: list[dict[str, Any]] = [
    {
        "slug": "urbansentinel",
        "title": localized_text("UrbanSentinel"),
        "subtitle": localized_text(
            "Videovigilancia Inteligente en Tiempo Real para Detección de Violencia Urbana"
        ),
        "description": localized_text(
            "Aplicación web de videovigilancia inteligente diseñada para detectar y clasificar de "
            "forma multietiqueta escenas de violencia física (forcejeos, golpes y patadas) en "
            "flujos de cámaras CCTV urbanas. Pensada para asistir a operadores de centros de "
            "monitoreo, reducir la fatiga visual y minimizar falsas alarmas mediante un pipeline "
            "asíncrono de tres capas empaquetado en Docker."
        ),
        "highlights": [
            localized_text(
                "Pipeline de inferencia en dos etapas (YOLO11 + Vision Transformers DINOv3 + "
                "Temporal Smoother) alcanzando 83.65% mAP y 66.98 FPS con 0.65 s de latencia "
                "end-to-end."
            ),
            localized_text(
                "Dataset propio consolidado (Urban Violence Dataset: 3,012 clips de 16 frames a "
                "30 FPS desde 554 videos de RWF-2000, RLVS, VioPeru y SCVD) balanceado con "
                "weighted random sampling."
            ),
            localized_text(
                "Arquitectura asíncrona dockerizada con FastAPI, alertas en vivo por WebSockets, "
                "panel interactivo en React y persistencia de incidentes y evidencias en "
                "PostgreSQL."
            ),
            localized_text(
                "Validación de usabilidad con 30 operadores reales bajo el protocolo estandarizado "
                "UEQ, obteniendo una calificación promedio de 4.17 / 5.00."
            ),
        ],
        "github_url": "https://github.com/urban-sentinel",
        "media_items": [],
        "is_featured": True,
        "display_order": 1,
        "skill_names": [
            "Python",
            "PyTorch",
            "OpenCV",
            "YOLO",
            "Vision Transformers",
            "FastAPI",
            "WebSockets",
            "React",
            "PostgreSQL",
            "Docker",
            "Pandas",
            "Azure Cloud",
        ],
    },
    {
        "slug": "clong",
        "title": localized_text("Clong"),
        "subtitle": localized_text(
            "Metrónomo de Escritorio Programable de Alta Precisión para Partituras"
        ),
        "description": localized_text(
            "Metrónomo de escritorio para Windows minimalista, liviano y sin drift, diseñado para "
            "practicar partituras de piano con cambios de tempo y firma de compás en tiempo real. "
            "Construido con Python, PySide6 (Qt 6), NumPy y sounddevice (PortAudio), y compilable "
            "en un ejecutable portable sin dependencias externas."
        ),
        "highlights": [
            localized_text(
                "Motor de audio en tiempo real a 44,100 Hz guiado por reloj absoluto de muestras "
                "en float64 (error <= 0.5 muestras, ~0.011 ms) sin timers de UI ni time.sleep()."
            ),
            localized_text(
                "Síntesis DSP procedural en NumPy de 3 timbres (Madera, Mecánico y Digital) con "
                "jerarquía sonora de 3 niveles, count-in configurable y cambios en vivo."
            ),
            localized_text(
                "Editor visual en modo oscuro con PySide6, compases simples y compuestos, "
                "reordenamiento drag-and-drop de bloques, atajos de teclado y guardado atómico "
                "en JSON."
            ),
            localized_text(
                "Arquitectura desacoplada validada con 68 pruebas unitarias en pytest y "
                "empaquetado en ejecutable portable (Clong.exe) mediante PyInstaller."
            ),
        ],
        "github_url": "https://github.com/Joshua-RG/Clong",
        "media_items": [],
        "is_featured": True,
        "display_order": 2,
        "skill_names": [
            "Python",
            "PySide6",
            "NumPy",
            "PortAudio",
            "PyInstaller",
            "Git",
        ],
    },
]


async def _ensure_portfolio_skills(session: AsyncSession) -> tuple[dict[str, Skill], int]:
    existing_rows = (await session.scalars(select(Skill))).all()
    skills_by_name: dict[str, Skill] = {skill.name: skill for skill in existing_rows}
    created = 0

    for item in PORTFOLIO_EXTRA_SKILLS:
        name = item["name"]
        if name in skills_by_name:
            continue
        skill = Skill(
            name=name,
            category=str(item["category"]),
            display_order=item["display_order"],
            extra_metadata=item.get("extra_metadata", {}),
        )
        session.add(skill)
        skills_by_name[name] = skill
        created += 1

    await session.flush()
    return skills_by_name, created


async def _seed_projects(
    session: AsyncSession,
    skills_by_name: dict[str, Skill],
) -> tuple[int, int]:
    existing_projects = (await session.scalars(select(Project))).all()
    projects_by_slug = {project.slug: project for project in existing_projects}

    existing_links = {
        (row.project_id, row.skill_id)
        for row in (await session.scalars(select(ProjectSkill))).all()
    }

    created_projects = 0
    created_links = 0

    for item in PROJECTS_DATA:
        slug = item["slug"]
        project = projects_by_slug.get(slug)
        if project is None:
            project = Project(
                slug=slug,
                title=item["title"],
                subtitle=item["subtitle"],
                description=item["description"],
                highlights=item["highlights"],
                github_url=item["github_url"],
                media_items=item["media_items"],
                is_featured=item["is_featured"],
                display_order=item["display_order"],
            )
            session.add(project)
            await session.flush()
            projects_by_slug[slug] = project
            created_projects += 1

        for skill_name in item["skill_names"]:
            skill = skills_by_name[skill_name]
            link_key = (project.id, skill.id)
            if link_key not in existing_links:
                session.add(ProjectSkill(project_id=project.id, skill_id=skill.id))
                existing_links.add(link_key)
                created_links += 1

    return created_projects, created_links


async def seed_portfolio(session: AsyncSession) -> dict[str, int]:
    skills_by_name, skills_created = await _ensure_portfolio_skills(session)
    projects_created, project_skills_created = await _seed_projects(session, skills_by_name)
    await session.commit()
    return {
        "skills": skills_created,
        "projects": projects_created,
        "project_skills": project_skills_created,
    }


async def main() -> None:
    session_factory = get_session_factory()
    async with session_factory() as session:
        summary = await seed_portfolio(session)
    await get_engine().dispose()
    print(f"Portfolio seed completed. Inserted rows: {summary}")


if __name__ == "__main__":
    asyncio.run(main())
