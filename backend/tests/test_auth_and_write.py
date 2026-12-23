"""Tests for admin edit-lock auth, rate limiting, media upload validation, and CV writes."""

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
from app.core.storage.s3_storage import get_storage_provider
from app.main import create_app
from app.modules.media.service import MAX_IMAGE_BYTES

TEST_PASSPHRASE = "crimson-test-passphrase-2026"
VALID_PNG_BYTES = b"\x89PNG\r\n\x1a\n" + b"\x00" * 64
VALID_PDF_BYTES = b"%PDF-1.7\n1 0 obj\n<<>>\nendobj\n%%EOF\n"
VALID_SVG_BYTES = b'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"></svg>'
UNSAFE_SVG_BYTES = b'<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'


class _InMemoryStorageProvider:
    def __init__(self) -> None:
        self.objects: dict[str, tuple[bytes, str]] = {}

    async def upload(self, *, data: bytes, key: str, content_type: str) -> str:
        self.objects[key] = (data, content_type)
        return self.get_public_url(key=key)

    async def delete(self, *, key: str) -> None:
        self.objects.pop(key, None)

    def get_public_url(self, *, key: str) -> str:
        return f"http://localhost:9000/media/{key.lstrip('/')}"


@pytest.fixture
def test_settings() -> Settings:
    base = get_settings()
    return base.model_copy(
        update={
            "jwt_secret_key": "pytest-jwt-secret-key-at-least-32-bytes-long",
            "admin_passphrase_hash": hash_passphrase(TEST_PASSPHRASE),
            "cookie_secure": False,
        }
    )


@pytest.fixture
def fake_storage() -> _InMemoryStorageProvider:
    return _InMemoryStorageProvider()


@pytest.fixture
def fresh_rate_limiter() -> SlidingWindowRateLimiter:
    return SlidingWindowRateLimiter(max_attempts=5, window_seconds=900)


@pytest.fixture
async def auth_client(
    test_settings: Settings,
    fake_storage: _InMemoryStorageProvider,
    fresh_rate_limiter: SlidingWindowRateLimiter,
) -> AsyncGenerator[httpx.AsyncClient, None]:
    engine = create_async_engine(test_settings.database_url, poolclass=NullPool)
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
    app.dependency_overrides[get_settings] = lambda: test_settings
    app.dependency_overrides[get_unlock_rate_limiter] = lambda: fresh_rate_limiter
    app.dependency_overrides[get_storage_provider] = lambda: fake_storage
    app.dependency_overrides[get_db_session] = _override_db_session

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        yield client

    await engine.dispose()


@pytest.mark.asyncio
async def test_write_and_upload_endpoints_require_admin_session(
    auth_client: httpx.AsyncClient,
) -> None:
    random_id = uuid.uuid4()
    protected_requests = [
        ("POST", "/api/v1/auth/lock", None),
        ("PATCH", "/api/v1/cv/profile", {"location": "Lima"}),
        ("POST", "/api/v1/cv/skills", {"name": "Rust", "category": "language"}),
        ("PATCH", f"/api/v1/cv/skills/{random_id}", {"name": "Rust"}),
        ("DELETE", f"/api/v1/cv/skills/{random_id}", None),
        (
            "POST",
            "/api/v1/cv/experiences",
            {
                "company": "Acme",
                "role": {"es": "Ingeniero"},
                "start_date": "2026-01-01",
            },
        ),
        (
            "POST",
            "/api/v1/cv/educations",
            {
                "institution": "UPC",
                "degree": {"es": "Grado"},
                "start_date": "2021-01-01",
            },
        ),
        (
            "POST",
            "/api/v1/cv/certifications",
            {
                "name": {"es": "Curso"},
                "issuer": "UPC",
                "issue_date": "2026-01-01",
            },
        ),
        (
            "POST",
            "/api/v1/cv/languages",
            {"name": {"es": "Francés"}, "level": {"es": "A2"}},
        ),
        (
            "POST",
            "/api/v1/cv/interests",
            {"title": {"es": "Ajedrez"}, "description": {"es": "Práctica semanal"}},
        ),
    ]

    for method, path, body in protected_requests:
        res = await auth_client.request(method, path, json=body)
        assert res.status_code == 401, f"{method} {path} should return 401"
        assert res.json()["error"]["code"] == "UNAUTHORIZED"

    upload_res = await auth_client.post(
        "/api/v1/media/upload",
        data={"folder": "avatars"},
        files={"file": ("avatar.png", VALID_PNG_BYTES, "image/png")},
    )
    assert upload_res.status_code == 401
    assert upload_res.json()["error"]["code"] == "UNAUTHORIZED"

    delete_media_res = await auth_client.request(
        "DELETE",
        "/api/v1/media",
        json={"key": "avatars/sample.png"},
    )
    assert delete_media_res.status_code == 401


@pytest.mark.asyncio
async def test_auth_unlock_status_and_lock_lifecycle(
    auth_client: httpx.AsyncClient,
) -> None:
    initial = await auth_client.get("/api/v1/auth/status")
    assert initial.status_code == 200
    assert initial.json() == {"is_admin": False}

    wrong = await auth_client.post("/api/v1/auth/unlock", json={"passphrase": "wrong-password"})
    assert wrong.status_code == 401
    assert wrong.json()["error"]["code"] == "UNAUTHORIZED"

    unlock_res = await auth_client.post(
        "/api/v1/auth/unlock",
        json={"passphrase": TEST_PASSPHRASE},
    )
    assert unlock_res.status_code == 200
    assert unlock_res.json() == {"is_admin": True}
    set_cookie = unlock_res.headers.get("set-cookie", "")
    assert "access_token=" in set_cookie
    assert "httponly" in set_cookie.lower()
    assert "samesite=lax" in set_cookie.lower()

    active = await auth_client.get("/api/v1/auth/status")
    assert active.status_code == 200
    assert active.json() == {"is_admin": True}

    lock_res = await auth_client.post("/api/v1/auth/lock")
    assert lock_res.status_code == 200
    assert lock_res.json() == {"is_admin": False}

    after_lock = await auth_client.get("/api/v1/auth/status")
    assert after_lock.status_code == 200
    assert after_lock.json() == {"is_admin": False}


@pytest.mark.asyncio
async def test_auth_unlock_rate_limit_blocks_after_five_attempts(
    auth_client: httpx.AsyncClient,
) -> None:
    headers = {"X-Forwarded-For": "203.0.113.10"}
    for _ in range(5):
        res = await auth_client.post(
            "/api/v1/auth/unlock",
            json={"passphrase": "bad-attempt"},
            headers=headers,
        )
        assert res.status_code == 401

    blocked = await auth_client.post(
        "/api/v1/auth/unlock",
        json={"passphrase": TEST_PASSPHRASE},
        headers=headers,
    )
    assert blocked.status_code == 429
    assert blocked.json()["error"]["code"] == "RATE_LIMIT_EXCEEDED"

    other_ip = await auth_client.post(
        "/api/v1/auth/unlock",
        json={"passphrase": TEST_PASSPHRASE},
        headers={"X-Forwarded-For": "203.0.113.11"},
    )
    assert other_ip.status_code == 200


@pytest.mark.asyncio
async def test_authenticated_cv_crud_and_profile_patch(
    auth_client: httpx.AsyncClient,
) -> None:
    unlock = await auth_client.post("/api/v1/auth/unlock", json={"passphrase": TEST_PASSPHRASE})
    assert unlock.status_code == 200

    # Profile patch and restore.
    original_profile = (await auth_client.get("/api/v1/cv/profile")).json()
    patch_profile = await auth_client.patch(
        "/api/v1/cv/profile",
        json={"bio_personal": {"es": "Nota temporal de prueba."}},
    )
    assert patch_profile.status_code == 200
    assert patch_profile.json()["bio_personal"]["value"] == "Nota temporal de prueba."

    restore_profile = await auth_client.patch(
        "/api/v1/cv/profile",
        json={"bio_personal": original_profile["bio_personal"]},
    )
    assert restore_profile.status_code == 200
    assert restore_profile.json()["bio_personal"] == original_profile["bio_personal"]

    # Skill CRUD + duplicate conflict.
    skill_name = f"PytestSkill-{uuid.uuid4().hex[:6]}"
    create_skill = await auth_client.post(
        "/api/v1/cv/skills",
        json={"name": skill_name, "category": "tool_cloud", "display_order": 99},
    )
    assert create_skill.status_code == 201
    skill_id = create_skill.json()["id"]

    duplicate_skill = await auth_client.post(
        "/api/v1/cv/skills",
        json={"name": skill_name, "category": "tool_cloud"},
    )
    assert duplicate_skill.status_code == 409
    assert duplicate_skill.json()["error"]["code"] == "CONFLICT"

    patch_skill = await auth_client.patch(
        f"/api/v1/cv/skills/{skill_id}",
        json={"display_order": 100},
    )
    assert patch_skill.status_code == 200
    assert patch_skill.json()["display_order"] == 100

    # Experience CRUD linked to temporary skill.
    create_exp = await auth_client.post(
        "/api/v1/cv/experiences",
        json={
            "company": "Test Lab",
            "role": {"es": "Ingeniero QA"},
            "start_date": "2026-01-01",
            "achievements": [{"es": "Automatización de pruebas."}],
            "skill_ids": [skill_id],
            "display_order": 99,
        },
    )
    assert create_exp.status_code == 201
    exp_id = create_exp.json()["id"]
    assert [item["id"] for item in create_exp.json()["skills"]] == [skill_id]

    patch_exp = await auth_client.patch(
        f"/api/v1/cv/experiences/{exp_id}",
        json={"location": "Remoto", "skill_ids": []},
    )
    assert patch_exp.status_code == 200
    assert patch_exp.json()["location"] == "Remoto"
    assert patch_exp.json()["skills"] == []

    del_exp = await auth_client.delete(f"/api/v1/cv/experiences/{exp_id}")
    assert del_exp.status_code == 204

    del_missing = await auth_client.delete(f"/api/v1/cv/experiences/{exp_id}")
    assert del_missing.status_code == 404
    assert del_missing.json()["error"]["code"] == "RESOURCE_NOT_FOUND"

    del_skill = await auth_client.delete(f"/api/v1/cv/skills/{skill_id}")
    assert del_skill.status_code == 204

    # Education, Certification, Language, and Interest CRUD with cleanup.
    edu = await auth_client.post(
        "/api/v1/cv/educations",
        json={
            "institution": "Instituto de Prueba",
            "degree": {"es": "Especialización"},
            "start_date": "2025-01-01",
            "display_order": 99,
        },
    )
    assert edu.status_code == 201
    edu_id = edu.json()["id"]
    assert (
        await auth_client.patch(f"/api/v1/cv/educations/{edu_id}", json={"location": "Lima"})
    ).status_code == 200
    assert (await auth_client.delete(f"/api/v1/cv/educations/{edu_id}")).status_code == 204

    cert = await auth_client.post(
        "/api/v1/cv/certifications",
        json={
            "name": {"es": "Certificación Temporal"},
            "issuer": "Entidad Test",
            "issue_date": "2026-05-01",
            "display_order": 99,
        },
    )
    assert cert.status_code == 201
    cert_id = cert.json()["id"]
    assert (
        await auth_client.patch(
            f"/api/v1/cv/certifications/{cert_id}",
            json={"distinction": {"es": "Mención Honrosa"}},
        )
    ).status_code == 200
    assert (await auth_client.delete(f"/api/v1/cv/certifications/{cert_id}")).status_code == 204

    lang = await auth_client.post(
        "/api/v1/cv/languages",
        json={"name": {"es": "Portugués"}, "level": {"es": "Básico"}, "display_order": 99},
    )
    assert lang.status_code == 201
    lang_id = lang.json()["id"]
    assert (
        await auth_client.patch(
            f"/api/v1/cv/languages/{lang_id}",
            json={"level": {"es": "Intermedio"}},
        )
    ).status_code == 200
    assert (await auth_client.delete(f"/api/v1/cv/languages/{lang_id}")).status_code == 204

    interest = await auth_client.post(
        "/api/v1/cv/interests",
        json={
            "title": {"es": "Fotografía"},
            "description": {"es": "Registro urbano."},
            "icon_key": "camera",
            "display_order": 99,
        },
    )
    assert interest.status_code == 201
    interest_id = interest.json()["id"]
    assert (
        await auth_client.patch(
            f"/api/v1/cv/interests/{interest_id}",
            json={"link_url": "/collections/photos"},
        )
    ).status_code == 200
    assert (await auth_client.delete(f"/api/v1/cv/interests/{interest_id}")).status_code == 204


@pytest.mark.asyncio
async def test_media_upload_validation_and_delete(
    auth_client: httpx.AsyncClient,
    fake_storage: _InMemoryStorageProvider,
) -> None:
    unlock = await auth_client.post("/api/v1/auth/unlock", json={"passphrase": TEST_PASSPHRASE})
    assert unlock.status_code == 200

    png_res = await auth_client.post(
        "/api/v1/media/upload",
        data={"folder": "avatars"},
        files={"file": ("portrait.png", VALID_PNG_BYTES, "image/png")},
    )
    assert png_res.status_code == 201
    png_body = png_res.json()
    assert png_body["key"].startswith("avatars/")
    assert png_body["key"].endswith(".png")
    assert png_body["content_type"] == "image/png"
    assert png_body["key"] in fake_storage.objects

    pdf_res = await auth_client.post(
        "/api/v1/media/upload",
        data={"folder": "cv"},
        files={"file": ("cv-andres.pdf", VALID_PDF_BYTES, "application/pdf")},
    )
    assert pdf_res.status_code == 201
    assert pdf_res.json()["key"].startswith("cv/")

    svg_res = await auth_client.post(
        "/api/v1/media/upload",
        data={"folder": "logos"},
        files={"file": ("upc.svg", VALID_SVG_BYTES, "image/svg+xml")},
    )
    assert svg_res.status_code == 201

    unsafe_svg = await auth_client.post(
        "/api/v1/media/upload",
        data={"folder": "logos"},
        files={"file": ("bad.svg", UNSAFE_SVG_BYTES, "image/svg+xml")},
    )
    assert unsafe_svg.status_code == 415
    assert unsafe_svg.json()["error"]["code"] == "UNSUPPORTED_MEDIA_TYPE"

    spoofed_png = await auth_client.post(
        "/api/v1/media/upload",
        data={"folder": "avatars"},
        files={"file": ("fake.png", b"not a real png file", "image/png")},
    )
    assert spoofed_png.status_code == 415

    disallowed_ext = await auth_client.post(
        "/api/v1/media/upload",
        data={"folder": "avatars"},
        files={"file": ("payload.exe", b"MZ...", "application/octet-stream")},
    )
    assert disallowed_ext.status_code == 415

    oversized_png = await auth_client.post(
        "/api/v1/media/upload",
        data={"folder": "certificates"},
        files={"file": ("huge.png", b"\x89PNG\r\n\x1a\n" + b"\x00" * MAX_IMAGE_BYTES, "image/png")},
    )
    assert oversized_png.status_code == 413
    assert oversized_png.json()["error"]["code"] == "PAYLOAD_TOO_LARGE"

    bad_folder = await auth_client.post(
        "/api/v1/media/upload",
        data={"folder": "invalid_folder"},
        files={"file": ("portrait.png", VALID_PNG_BYTES, "image/png")},
    )
    assert bad_folder.status_code == 422
    assert bad_folder.json()["error"]["code"] == "VALIDATION_ERROR"

    del_res = await auth_client.request(
        "DELETE",
        "/api/v1/media",
        json={"key": png_body["key"]},
    )
    assert del_res.status_code == 204
    assert png_body["key"] not in fake_storage.objects

    traversal_res = await auth_client.request(
        "DELETE",
        "/api/v1/media",
        json={"key": "../etc/passwd"},
    )
    assert traversal_res.status_code == 400
    assert traversal_res.json()["error"]["code"] == "BAD_REQUEST"
