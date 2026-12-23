"""Idempotent seed script for initial Crimson Archive CV data."""

import asyncio
from datetime import date
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_engine, get_session_factory
from app.modules.cv.models import (
    Certification,
    Education,
    Experience,
    ExperienceSkill,
    Interest,
    Language,
    Profile,
    Skill,
    SkillCategory,
)
from app.shared.types import localized_text

PROFILE_DATA: dict[str, Any] = {
    "full_name": "Andrés Joshua Rodríguez Guerrero",
    "headline": localized_text("Ingeniero de Software | Data, Backend e IA"),
    "bio_professional": localized_text(
        "Egresado de Ciencias de la Computación en la UPC, con sólida base en desarrollo de "
        "software (Python, Java - Springboot, React, Angular y APIs) y formación especializada en "
        "datos e inteligencia artificial (SQL, Power BI y Excel). Cuento con experiencia práctica "
        "construyendo aplicaciones web, optimizando consultas en SQL y automatizando flujos de "
        "datos con PostgreSQL e IA aplicada. Busco integrarme a un equipo de Analítica de "
        "Datos/BI, Inteligencia Artificial o Desarrollo de Software para diseñar soluciones "
        "escalables, automatizar procesos y transformar información en decisiones clave para el "
        "negocio."
    ),
    "bio_personal": None,
    "avatar_url": None,
    "cv_pdf_url": None,
    "is_available": True,
    "availability_label": localized_text("Disponible para oportunidades"),
    "email": "arguerrero06@gmail.com",
    "phone": "+51 947 827 323",
    "location": "Lima, Perú",
    "social_links": [
        {
            "platform": "linkedin",
            "label": "linkedin.com/in/andres-joshua-rodriguez",
            "url": "https://linkedin.com/in/andres-joshua-rodriguez",
        },
        {
            "platform": "github",
            "label": "github.com/Joshua-RG",
            "url": "https://github.com/Joshua-RG",
        },
    ],
    "extra_metadata": {},
}

SKILLS_DATA: list[dict[str, Any]] = [
    # Languages
    {"name": "Python", "category": SkillCategory.LANGUAGE, "display_order": 1},
    {"name": "Java", "category": SkillCategory.LANGUAGE, "display_order": 2},
    {"name": "C++", "category": SkillCategory.LANGUAGE, "display_order": 3},
    {"name": "C#", "category": SkillCategory.LANGUAGE, "display_order": 4},
    {"name": "JavaScript", "category": SkillCategory.LANGUAGE, "display_order": 5},
    {"name": "SQL", "category": SkillCategory.LANGUAGE, "display_order": 6},
    {"name": "Bash", "category": SkillCategory.LANGUAGE, "display_order": 7},
    # Frameworks and libraries
    {"name": "React", "category": SkillCategory.FRAMEWORK, "display_order": 1},
    {"name": "Angular", "category": SkillCategory.FRAMEWORK, "display_order": 2},
    {"name": "Spring Framework", "category": SkillCategory.FRAMEWORK, "display_order": 3},
    {"name": "FastAPI", "category": SkillCategory.FRAMEWORK, "display_order": 4},
    {"name": "Pandas", "category": SkillCategory.FRAMEWORK, "display_order": 5},
    {"name": "Scikit-Learn", "category": SkillCategory.FRAMEWORK, "display_order": 6},
    {"name": "OpenCV", "category": SkillCategory.FRAMEWORK, "display_order": 7},
    {
        "name": ".NET",
        "category": SkillCategory.FRAMEWORK,
        "display_order": 8,
        "extra_metadata": {"experience_tag_only": True},
    },
    {
        "name": "Angular 19",
        "category": SkillCategory.FRAMEWORK,
        "display_order": 9,
        "extra_metadata": {"experience_tag_only": True},
    },
    # Databases
    {"name": "PostgreSQL", "category": SkillCategory.DATABASE, "display_order": 1},
    {"name": "SQL Server", "category": SkillCategory.DATABASE, "display_order": 2},
    {"name": "MySQL", "category": SkillCategory.DATABASE, "display_order": 3},
    {
        "name": "pgvector",
        "category": SkillCategory.DATABASE,
        "display_order": 4,
        "extra_metadata": {"experience_tag_only": True},
    },
    # Tools and cloud
    {
        "name": "Power BI (DAX, Power Query)",
        "category": SkillCategory.TOOL_CLOUD,
        "display_order": 1,
    },
    {
        "name": "Excel (Intermedio-Avanzado)",
        "category": SkillCategory.TOOL_CLOUD,
        "display_order": 2,
    },
    {"name": "Docker", "category": SkillCategory.TOOL_CLOUD, "display_order": 3},
    {"name": "Git", "category": SkillCategory.TOOL_CLOUD, "display_order": 4},
    {"name": "Azure Cloud", "category": SkillCategory.TOOL_CLOUD, "display_order": 5},
    {"name": "n8n", "category": SkillCategory.TOOL_CLOUD, "display_order": 6},
    {"name": "VS Code", "category": SkillCategory.TOOL_CLOUD, "display_order": 7},
    {
        "name": "Google Gemini",
        "category": SkillCategory.TOOL_CLOUD,
        "display_order": 8,
        "extra_metadata": {"experience_tag_only": True},
    },
    {
        "name": "IA",
        "category": SkillCategory.TOOL_CLOUD,
        "display_order": 9,
        "extra_metadata": {"experience_tag_only": True},
    },
    {
        "name": "SOLID",
        "category": SkillCategory.TOOL_CLOUD,
        "display_order": 10,
        "extra_metadata": {"experience_tag_only": True},
    },
    # Soft skills
    {"name": "Pensamiento analítico", "category": SkillCategory.SOFT_SKILL, "display_order": 1},
    {
        "name": "Resolución de problemas complejos",
        "category": SkillCategory.SOFT_SKILL,
        "display_order": 2,
    },
    {
        "name": "Adaptabilidad ágil (Scrum)",
        "category": SkillCategory.SOFT_SKILL,
        "display_order": 3,
    },
    {"name": "Comunicación efectiva", "category": SkillCategory.SOFT_SKILL, "display_order": 4},
    {"name": "Trabajo colaborativo", "category": SkillCategory.SOFT_SKILL, "display_order": 5},
]

EXPERIENCES_DATA: list[dict[str, Any]] = [
    {
        "company": "Fractal",
        "role": localized_text("Trainee de Desarrollo de Software"),
        "start_date": date(2026, 3, 1),
        "end_date": date(2026, 6, 30),
        "is_current": False,
        "location": "Lima, Perú",
        "achievements": [
            localized_text(
                "Participé en un programa intensivo de capacitación bajo estándares profesionales, "
                "estructurando aplicaciones web escalables con React mediante arquitectura de "
                "componentes y gestión de estados."
            ),
            localized_text(
                "Apliqué buenas prácticas de ingeniería de la industria (Clean Code y principios "
                "SOLID) en la simulación y construcción de servicios backend utilizando C# y el "
                "ecosistema .NET."
            ),
            localized_text(
                "Resolví ejercicios técnicos de diseño relacional y optimización de consultas "
                "(queries) en SQL Server, priorizando la eficiencia y el afinamiento en el "
                "rendimiento de datos."
            ),
            localized_text(
                "Emulé entornos corporativos colaborativos, gestionando flujos de trabajo y "
                "resolución de conflictos mediante el uso avanzado de Git, comandos en Bash y "
                "metodologías ágiles."
            ),
        ],
        "skill_names": ["React", "C#", ".NET", "SQL Server", "Git", "Bash", "SOLID"],
        "display_order": 1,
    },
    {
        "company": "Corte Superior de Justicia de Ayacucho",
        "role": localized_text("Practicante Preprofesional de Sistemas e IA"),
        "start_date": date(2025, 8, 1),
        "end_date": date(2025, 11, 30),
        "is_current": False,
        "location": "Ayacucho (Virtual), Perú",
        "achievements": [
            localized_text(
                "Contribuí al desarrollo frontend de un sistema de Biblioteca Virtual con Agente "
                "Judicial utilizando Angular 19, implementando componentes de interfaz dentro de "
                "una arquitectura modular para optimizar la carga."
            ),
            localized_text(
                "Configuré flujos de automatización visuales con n8n para la generación de "
                "embeddings desde documentos legales (PDFs) integrando el modelo de IA Google "
                "Gemini."
            ),
            localized_text(
                "Integré el almacenamiento de vectores semánticos en PostgreSQL (PGVector), "
                "ajustando los parámetros de fragmentación de texto (Text Splitter) para mejorar "
                "la búsqueda conversacional."
            ),
            localized_text(
                "Validé el comportamiento del sistema ejecutando pruebas funcionales de la "
                "interfaz y del flujo del agente inteligente."
            ),
        ],
        "skill_names": ["Angular 19", "n8n", "Google Gemini", "PostgreSQL", "pgvector", "IA"],
        "display_order": 2,
    },
]

EDUCATIONS_DATA: list[dict[str, Any]] = [
    {
        "institution": "Universidad Peruana de Ciencias Aplicadas (UPC)",
        "degree": localized_text("Egresado de Ciencias de la Computación"),
        "start_date": date(2021, 3, 1),
        "end_date": date(2026, 12, 1),
        "location": "Lima, Perú",
        "description": None,
        "display_order": 1,
    },
]

CERTIFICATIONS_DATA: list[dict[str, Any]] = [
    {
        "name": localized_text("Gestión de Bases de Datos con SQL"),
        "issuer": "Postgrado UPC",
        "issue_date": date(2026, 11, 1),
        "distinction": localized_text("Primer Puesto - Nota: 20/20"),
        "display_order": 1,
    },
    {
        "name": localized_text("Power BI para la Gestión de Datos"),
        "issuer": "Postgrado UPC",
        "issue_date": date(2026, 11, 1),
        "distinction": localized_text("Nota: 19/20"),
        "display_order": 2,
    },
    {
        "name": localized_text("Cloud Security Basics"),
        "issuer": "University of Minnesota (Coursera)",
        "issue_date": date(2026, 11, 1),
        "distinction": None,
        "display_order": 3,
    },
    {
        "name": localized_text("Version Control with Git"),
        "issuer": "Atlassian (Coursera)",
        "issue_date": date(2026, 11, 1),
        "distinction": None,
        "display_order": 4,
    },
    {
        "name": localized_text("Generative AI with Large Language Models"),
        "issuer": "DeepLearning.AI & AWS (Coursera)",
        "issue_date": date(2026, 9, 1),
        "distinction": None,
        "display_order": 5,
    },
    {
        "name": localized_text("Gestión Estratégica de tu Talento"),
        "issuer": "Campus Romero",
        "issue_date": date(2026, 6, 1),
        "distinction": None,
        "display_order": 6,
    },
    {
        "name": localized_text("Excel Skills for Business Intermediate"),
        "issuer": "Macquarie University (Coursera)",
        "issue_date": date(2025, 7, 1),
        "distinction": None,
        "display_order": 7,
    },
    {
        "name": localized_text("Python for Everybody"),
        "issuer": "University of Michigan (Coursera)",
        "issue_date": date(2024, 11, 1),
        "distinction": None,
        "display_order": 8,
    },
]

LANGUAGES_DATA: list[dict[str, Any]] = [
    {
        "name": localized_text("Español"),
        "level": localized_text("Nativo"),
        "certification": None,
        "display_order": 1,
    },
    {
        "name": localized_text("Inglés"),
        "level": localized_text("Nivel B2"),
        "certification": "Linguaskill",
        "display_order": 2,
    },
]

INTERESTS_DATA: list[dict[str, Any]] = [
    {
        "title": localized_text("Videojuegos"),
        "description": localized_text(
            "Colección personal, calificaciones y bitácora de títulos jugados."
        ),
        "icon_key": "gamepad-2",
        "display_order": 1,
    },
    {
        "title": localized_text("Anime y Manga"),
        "description": localized_text("Registro de series, lecturas y colecciones personales."),
        "icon_key": "book-open",
        "display_order": 2,
    },
    {
        "title": localized_text("Música e Instrumentos"),
        "description": localized_text("Repertorio aprendido en guitarra y piano."),
        "icon_key": "music",
        "display_order": 3,
    },
]


async def _seed_profile(session: AsyncSession) -> bool:
    existing = await session.scalar(select(Profile).limit(1))
    if existing is not None:
        return False
    session.add(Profile(**PROFILE_DATA))
    return True


async def _seed_skills(session: AsyncSession) -> tuple[dict[str, Skill], int]:
    result = await session.scalars(select(Skill))
    skills_by_name: dict[str, Skill] = {skill.name: skill for skill in result.all()}
    created = 0

    for item in SKILLS_DATA:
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


async def _seed_experiences(
    session: AsyncSession,
    skills_by_name: dict[str, Skill],
) -> tuple[int, int]:
    existing_rows = (await session.scalars(select(Experience))).all()
    existing_by_key = {(exp.company, exp.start_date): exp for exp in existing_rows}

    existing_links = {
        (row.experience_id, row.skill_id)
        for row in (await session.scalars(select(ExperienceSkill))).all()
    }

    created_experiences = 0
    created_links = 0

    for item in EXPERIENCES_DATA:
        key = (item["company"], item["start_date"])
        experience = existing_by_key.get(key)
        if experience is None:
            experience = Experience(
                company=item["company"],
                role=item["role"],
                start_date=item["start_date"],
                end_date=item["end_date"],
                is_current=item["is_current"],
                location=item["location"],
                achievements=item["achievements"],
                display_order=item["display_order"],
            )
            session.add(experience)
            await session.flush()
            existing_by_key[key] = experience
            created_experiences += 1

        for skill_name in item["skill_names"]:
            skill = skills_by_name[skill_name]
            link_key = (experience.id, skill.id)
            if link_key not in existing_links:
                session.add(ExperienceSkill(experience_id=experience.id, skill_id=skill.id))
                existing_links.add(link_key)
                created_links += 1

    return created_experiences, created_links


async def _seed_educations(session: AsyncSession) -> int:
    existing_keys = {
        (edu.institution, edu.start_date)
        for edu in (await session.scalars(select(Education))).all()
    }
    created = 0
    for item in EDUCATIONS_DATA:
        key = (item["institution"], item["start_date"])
        if key in existing_keys:
            continue
        session.add(Education(**item))
        existing_keys.add(key)
        created += 1
    return created


async def _seed_certifications(session: AsyncSession) -> int:
    existing_keys = {
        (cert.issuer, cert.issue_date, cert.name.get("es"))
        for cert in (await session.scalars(select(Certification))).all()
    }
    created = 0
    for item in CERTIFICATIONS_DATA:
        key = (item["issuer"], item["issue_date"], item["name"].get("es"))
        if key in existing_keys:
            continue
        session.add(Certification(**item))
        existing_keys.add(key)
        created += 1
    return created


async def _seed_languages(session: AsyncSession) -> int:
    existing_names = {
        lang.name.get("es") for lang in (await session.scalars(select(Language))).all()
    }
    created = 0
    for item in LANGUAGES_DATA:
        name_es = item["name"].get("es")
        if name_es in existing_names:
            continue
        session.add(Language(**item))
        existing_names.add(name_es)
        created += 1
    return created


async def _seed_interests(session: AsyncSession) -> int:
    existing_titles = {
        interest.title.get("es") for interest in (await session.scalars(select(Interest))).all()
    }
    created = 0
    for item in INTERESTS_DATA:
        title_es = item["title"].get("es")
        if title_es in existing_titles:
            continue
        session.add(Interest(**item))
        existing_titles.add(title_es)
        created += 1
    return created


async def seed_cv(session: AsyncSession) -> dict[str, int]:
    profile_created = 1 if await _seed_profile(session) else 0
    skills_by_name, skills_created = await _seed_skills(session)
    experiences_created, experience_skills_created = await _seed_experiences(
        session,
        skills_by_name,
    )
    educations_created = await _seed_educations(session)
    certifications_created = await _seed_certifications(session)
    languages_created = await _seed_languages(session)
    interests_created = await _seed_interests(session)

    await session.commit()
    return {
        "profile": profile_created,
        "skills": skills_created,
        "experiences": experiences_created,
        "experience_skills": experience_skills_created,
        "educations": educations_created,
        "certifications": certifications_created,
        "languages": languages_created,
        "interests": interests_created,
    }


async def main() -> None:
    session_factory = get_session_factory()
    async with session_factory() as session:
        summary = await seed_cv(session)
    await get_engine().dispose()
    print(f"CV seed completed. Inserted rows: {summary}")


if __name__ == "__main__":
    asyncio.run(main())
