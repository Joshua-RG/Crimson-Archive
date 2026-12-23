"""Tests for public read-only CV endpoints, skill filtering, i18n fallback, and error contract."""

from collections.abc import AsyncGenerator

import httpx
import pytest
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import NullPool

from app.core.config import get_settings
from app.core.database import get_db_session
from app.main import create_app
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
from app.modules.cv.router import get_cv_service
from app.modules.cv.service import CVService
from app.shared.types import resolve_localized_text

EXPECTED_BIO_START = (
    "Egresado de Ciencias de la Computación en la UPC, con sólida base en desarrollo de software"
)
EXPERIENCE_ONLY_TAGS = {".NET", "Angular 19", "pgvector", "Google Gemini", "IA", "SOLID"}


class _EmptyCVRepository:
    async def get_profile(self) -> Profile | None:
        return None

    async def list_experiences(self) -> list[Experience]:
        return []

    async def list_educations(self) -> list[Education]:
        return []

    async def list_certifications(self) -> list[Certification]:
        return []

    async def list_skills(
        self,
        *,
        category: SkillCategory | None = None,
        include_experience_only: bool = False,
    ) -> list[Skill]:
        return []

    async def list_languages(self) -> list[Language]:
        return []

    async def list_interests(self) -> list[Interest]:
        return []


@pytest.fixture
async def db_client() -> AsyncGenerator[httpx.AsyncClient, None]:
    settings = get_settings()
    # NullPool avoids cross-event-loop connection reuse across isolated async tests.
    engine = create_async_engine(settings.database_url, poolclass=NullPool)
    session_factory = async_sessionmaker(
        bind=engine,
        class_=AsyncSession,
        expire_on_commit=False,
        autoflush=False,
    )

    async def _override_db_session() -> AsyncGenerator[AsyncSession, None]:
        async with session_factory() as session:
            yield session

    app = create_app()
    app.dependency_overrides[get_db_session] = _override_db_session

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        yield client

    await engine.dispose()


@pytest.mark.asyncio
async def test_get_full_cv_returns_seeded_contract_and_updated_bio(
    db_client: httpx.AsyncClient,
) -> None:
    response = await db_client.get("/api/v1/cv")
    assert response.status_code == 200

    body = response.json()
    assert body["lang"] == "es"
    assert body["profile"]["full_name"] == "Andrés Joshua Rodríguez Guerrero"
    assert body["profile"]["bio_professional"]["value"].startswith(EXPECTED_BIO_START)
    assert body["profile"]["bio_professional"]["es"] == body["profile"]["bio_professional"]["value"]
    assert len(body["profile"]["social_links"]) == 2

    assert len(body["experiences"]) == 2
    assert [exp["company"] for exp in body["experiences"]] == [
        "Fractal",
        "Corte Superior de Justicia de Ayacucho",
    ]
    assert len(body["educations"]) == 1
    assert len(body["certifications"]) == 8
    assert body["certifications"][0]["distinction"]["value"] == "Primer Puesto - Nota: 20/20"
    assert body["certifications"][1]["distinction"]["value"] == "Nota: 19/20"
    assert len(body["languages"]) == 2
    assert len(body["interests"]) == 3

    for key in ("experiences", "educations", "certifications", "languages", "interests"):
        orders = [item["display_order"] for item in body[key]]
        assert orders == sorted(orders)


@pytest.mark.asyncio
async def test_skills_filter_excludes_experience_tag_only_but_keeps_experience_tags(
    db_client: httpx.AsyncClient,
) -> None:
    cv_response = await db_client.get("/api/v1/cv")
    assert cv_response.status_code == 200
    cv_data = cv_response.json()

    grouped = cv_data["skills"]
    assert len(grouped["language"]) == 7
    assert len(grouped["framework"]) == 7
    assert len(grouped["database"]) == 3
    assert len(grouped["tool_cloud"]) == 7
    assert len(grouped["soft_skill"]) == 5

    all_general_names = {
        skill["name"] for category_items in grouped.values() for skill in category_items
    }
    assert len(all_general_names) == 29
    assert all_general_names.isdisjoint(EXPERIENCE_ONLY_TAGS)

    fractal_tags = {skill["name"] for skill in cv_data["experiences"][0]["skills"]}
    assert fractal_tags == {"React", "C#", ".NET", "SQL Server", "Git", "Bash", "SOLID"}

    corte_tags = {skill["name"] for skill in cv_data["experiences"][1]["skills"]}
    assert corte_tags == {"Angular 19", "n8n", "Google Gemini", "PostgreSQL", "pgvector", "IA"}

    skills_default = await db_client.get("/api/v1/cv/skills")
    assert skills_default.status_code == 200
    default_names = {item["name"] for item in skills_default.json()}
    assert len(default_names) == 29
    assert default_names.isdisjoint(EXPERIENCE_ONLY_TAGS)

    skills_all = await db_client.get("/api/v1/cv/skills?include_experience_only=true")
    assert skills_all.status_code == 200
    all_names = {item["name"] for item in skills_all.json()}
    assert len(all_names) == 35
    assert EXPERIENCE_ONLY_TAGS.issubset(all_names)

    skills_db = await db_client.get("/api/v1/cv/skills?category=database")
    assert skills_db.status_code == 200
    assert {item["name"] for item in skills_db.json()} == {"PostgreSQL", "SQL Server", "MySQL"}


@pytest.mark.asyncio
async def test_subresource_endpoints_return_ordered_lists(
    db_client: httpx.AsyncClient,
) -> None:
    profile_res = await db_client.get("/api/v1/cv/profile")
    assert profile_res.status_code == 200
    assert profile_res.json()["email"] == "arguerrero06@gmail.com"

    expected_counts = {
        "/api/v1/cv/experiences": 2,
        "/api/v1/cv/educations": 1,
        "/api/v1/cv/certifications": 8,
        "/api/v1/cv/languages": 2,
        "/api/v1/cv/interests": 3,
    }
    for path, count in expected_counts.items():
        res = await db_client.get(path)
        assert res.status_code == 200
        items = res.json()
        assert len(items) == count
        orders = [item["display_order"] for item in items]
        assert orders == sorted(orders)


@pytest.mark.asyncio
async def test_lang_en_falls_back_safely_to_es_when_missing(
    db_client: httpx.AsyncClient,
) -> None:
    response = await db_client.get("/api/v1/cv?lang=en")
    assert response.status_code == 200

    body = response.json()
    assert body["lang"] == "en"
    headline = body["profile"]["headline"]
    assert headline["en"] is None
    assert headline["value"] == headline["es"]


def test_resolve_localized_text_uses_en_when_available() -> None:
    resolved_en = resolve_localized_text(
        {"es": "Ingeniero de Software", "en": "Software Engineer"},
        lang="en",
    )
    assert resolved_en.value == "Software Engineer"
    assert resolved_en.es == "Ingeniero de Software"
    assert resolved_en.en == "Software Engineer"

    fallback = resolve_localized_text({"es": "Ingeniero de Software", "en": "   "}, lang="en")
    assert fallback.value == "Ingeniero de Software"


@pytest.mark.asyncio
async def test_missing_profile_returns_uniform_404_error() -> None:
    app = create_app()
    app.dependency_overrides[get_cv_service] = lambda: CVService(_EmptyCVRepository())

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        for path in ("/api/v1/cv/profile", "/api/v1/cv"):
            response = await client.get(path)
            assert response.status_code == 404
            payload = response.json()
            assert set(payload.keys()) == {"error"}
            assert payload["error"]["code"] == "RESOURCE_NOT_FOUND"
            assert isinstance(payload["error"]["message"], str)
            assert payload["error"]["details"] is None


@pytest.mark.asyncio
async def test_unknown_route_returns_uniform_404_error() -> None:
    app = create_app()
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/v1/cv/nonexistent")

    assert response.status_code == 404
    payload = response.json()
    assert set(payload.keys()) == {"error"}
    assert payload["error"]["code"] == "RESOURCE_NOT_FOUND"
    assert payload["error"]["details"] is None


@pytest.mark.asyncio
async def test_invalid_query_params_return_uniform_422_error() -> None:
    app = create_app()
    app.dependency_overrides[get_cv_service] = lambda: CVService(_EmptyCVRepository())

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        lang_res = await client.get("/api/v1/cv?lang=fr")
        cat_res = await client.get("/api/v1/cv/skills?category=invalid_category")

    for response in (lang_res, cat_res):
        assert response.status_code == 422
        payload = response.json()
        assert set(payload.keys()) == {"error"}
        assert payload["error"]["code"] == "VALIDATION_ERROR"
        assert isinstance(payload["error"]["message"], str)
        assert isinstance(payload["error"]["details"], list)
        assert len(payload["error"]["details"]) >= 1
