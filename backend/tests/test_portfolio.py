"""Tests for Portfolio public read endpoints, tag filters, media validation, and admin CRUD."""

import uuid
from collections.abc import AsyncGenerator

import httpx
import pytest
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import NullPool

from app.core.config import Settings, get_settings
from app.core.database import get_db_session
from app.core.security import (
    SlidingWindowRateLimiter,
    get_unlock_rate_limiter,
    hash_passphrase,
)
from app.main import create_app

TEST_PASSPHRASE = "portfolio-pytest-passphrase-2026"


@pytest.fixture
def portfolio_settings() -> Settings:
    base = get_settings()
    return base.model_copy(
        update={
            "jwt_secret_key": "pytest-portfolio-secret-key-at-least-32-bytes",
            "admin_passphrase_hash": hash_passphrase(TEST_PASSPHRASE),
            "cookie_secure": False,
        }
    )


@pytest.fixture
async def portfolio_client(
    portfolio_settings: Settings,
) -> AsyncGenerator[httpx.AsyncClient, None]:
    engine = create_async_engine(portfolio_settings.database_url, poolclass=NullPool)
    session_factory = async_sessionmaker(
        bind=engine,
        class_=AsyncSession,
        expire_on_commit=False,
        autoflush=False,
    )

    async def _override_db_session() -> AsyncGenerator[AsyncSession, None]:
        async with session_factory() as session:
            yield session

    rate_limiter = SlidingWindowRateLimiter(max_attempts=10, window_seconds=900)
    app = create_app()
    app.dependency_overrides[get_settings] = lambda: portfolio_settings
    app.dependency_overrides[get_unlock_rate_limiter] = lambda: rate_limiter
    app.dependency_overrides[get_db_session] = _override_db_session

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        yield client

    await engine.dispose()


@pytest.mark.asyncio
async def test_get_portfolio_returns_seeded_projects_and_available_skills(
    portfolio_client: httpx.AsyncClient,
) -> None:
    response = await portfolio_client.get("/api/v1/portfolio")
    assert response.status_code == 200

    body = response.json()
    assert body["lang"] == "es"
    assert len(body["projects"]) == 2
    assert [proj["slug"] for proj in body["projects"]] == ["urbansentinel", "clong"]

    urban = body["projects"][0]
    assert urban["title"]["value"] == "UrbanSentinel"
    assert urban["github_url"] == "https://github.com/urban-sentinel"
    assert len(urban["highlights"]) == 4
    assert len(urban["skills"]) == 12

    clong = body["projects"][1]
    assert clong["title"]["value"] == "Clong"
    assert clong["github_url"] == "https://github.com/Joshua-RG/Clong"
    assert len(clong["highlights"]) == 4
    assert len(clong["skills"]) == 6

    available_names = {skill["name"] for skill in body["available_skills"]}
    assert {"Python", "PyTorch", "FastAPI", "PySide6", "NumPy"}.issubset(available_names)


@pytest.mark.asyncio
async def test_get_portfolio_filters_by_skill_and_lang_fallback(
    portfolio_client: httpx.AsyncClient,
) -> None:
    pyside_res = await portfolio_client.get("/api/v1/portfolio?skill=PySide6")
    assert pyside_res.status_code == 200
    assert [proj["slug"] for proj in pyside_res.json()["projects"]] == ["clong"]

    case_insensitive = await portfolio_client.get("/api/v1/portfolio?skill=pyside6")
    assert case_insensitive.status_code == 200
    assert [proj["slug"] for proj in case_insensitive.json()["projects"]] == ["clong"]

    python_res = await portfolio_client.get("/api/v1/portfolio?skill=Python&lang=en")
    assert python_res.status_code == 200
    python_body = python_res.json()
    assert python_body["lang"] == "en"
    assert len(python_body["projects"]) == 2
    assert python_body["projects"][0]["title"]["value"] == python_body["projects"][0]["title"]["es"]


@pytest.mark.asyncio
async def test_get_project_by_id_and_uniform_errors(
    portfolio_client: httpx.AsyncClient,
) -> None:
    list_res = await portfolio_client.get("/api/v1/portfolio")
    first_id = list_res.json()["projects"][0]["id"]

    detail_res = await portfolio_client.get(f"/api/v1/portfolio/projects/{first_id}")
    assert detail_res.status_code == 200
    assert detail_res.json()["id"] == first_id

    missing_res = await portfolio_client.get(f"/api/v1/portfolio/projects/{uuid.uuid4()}")
    assert missing_res.status_code == 404
    assert missing_res.json()["error"]["code"] == "RESOURCE_NOT_FOUND"

    invalid_lang = await portfolio_client.get("/api/v1/portfolio?lang=fr")
    assert invalid_lang.status_code == 422
    assert invalid_lang.json()["error"]["code"] == "VALIDATION_ERROR"


@pytest.mark.asyncio
async def test_portfolio_write_endpoints_require_admin_session(
    portfolio_client: httpx.AsyncClient,
) -> None:
    sample_id = uuid.uuid4()
    payload = {
        "title": {"es": "Proyecto Demo"},
        "subtitle": {"es": "Subtítulo"},
        "description": {"es": "Descripción"},
    }
    create_res = await portfolio_client.post("/api/v1/portfolio/projects", json=payload)
    assert create_res.status_code == 401
    assert create_res.json()["error"]["code"] == "UNAUTHORIZED"

    patch_res = await portfolio_client.patch(
        f"/api/v1/portfolio/projects/{sample_id}",
        json={"is_featured": True},
    )
    assert patch_res.status_code == 401

    delete_res = await portfolio_client.delete(f"/api/v1/portfolio/projects/{sample_id}")
    assert delete_res.status_code == 401


@pytest.mark.asyncio
async def test_authenticated_portfolio_crud_and_media_validation(
    portfolio_client: httpx.AsyncClient,
) -> None:
    unlock = await portfolio_client.post(
        "/api/v1/auth/unlock",
        json={"passphrase": TEST_PASSPHRASE},
    )
    assert unlock.status_code == 200

    skills = (await portfolio_client.get("/api/v1/cv/skills")).json()
    python_skill_id = next(item["id"] for item in skills if item["name"] == "Python")

    # Invalid YouTube URL must be rejected with 422 VALIDATION_ERROR.
    bad_video = await portfolio_client.post(
        "/api/v1/portfolio/projects",
        json={
            "title": {"es": "Video Inválido"},
            "subtitle": {"es": "Subtítulo"},
            "description": {"es": "Descripción"},
            "media_items": [
                {"type": "youtube", "url": "https://example.com/not-youtube", "order": 1}
            ],
        },
    )
    assert bad_video.status_code == 422
    assert bad_video.json()["error"]["code"] == "VALIDATION_ERROR"

    unique_slug = f"pytest-project-{uuid.uuid4().hex[:6]}"
    create_res = await portfolio_client.post(
        "/api/v1/portfolio/projects",
        json={
            "slug": unique_slug,
            "title": {"es": "Proyecto de Prueba"},
            "subtitle": {"es": "Subtítulo de prueba"},
            "description": {"es": "Descripción técnica temporal."},
            "highlights": [{"es": "Logro técnico 1"}],
            "github_url": "https://github.com/Joshua-RG/sample",
            "media_items": [
                {
                    "type": "youtube",
                    "url": "https://youtu.be/dQw4w9WgXcQ",
                    "caption": {"es": "Demo en vivo"},
                    "order": 1,
                },
                {
                    "type": "image",
                    "url": "http://localhost:9000/media/projects/sample.webp",
                    "caption": {"es": "Captura principal"},
                    "order": 2,
                },
            ],
            "skill_ids": [python_skill_id],
            "is_featured": False,
            "display_order": 99,
        },
    )
    assert create_res.status_code == 201
    created = create_res.json()
    project_id = created["id"]
    assert created["slug"] == unique_slug
    assert len(created["media_items"]) == 2
    assert created["media_items"][0]["embed_url"] == (
        "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"
    )
    assert created["media_items"][1]["embed_url"] is None
    assert [skill["id"] for skill in created["skills"]] == [python_skill_id]

    duplicate_slug = await portfolio_client.post(
        "/api/v1/portfolio/projects",
        json={
            "slug": unique_slug,
            "title": {"es": "Duplicado"},
            "subtitle": {"es": "Subtítulo"},
            "description": {"es": "Descripción"},
        },
    )
    assert duplicate_slug.status_code == 409
    assert duplicate_slug.json()["error"]["code"] == "CONFLICT"

    patch_res = await portfolio_client.patch(
        f"/api/v1/portfolio/projects/{project_id}",
        json={"is_featured": True, "skill_ids": []},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["is_featured"] is True
    assert patch_res.json()["skills"] == []

    delete_res = await portfolio_client.delete(f"/api/v1/portfolio/projects/{project_id}")
    assert delete_res.status_code == 204

    after_delete = await portfolio_client.get(f"/api/v1/portfolio/projects/{project_id}")
    assert after_delete.status_code == 404
