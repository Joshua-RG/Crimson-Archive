---
name: new-module
description: Protocolo estandarizado para añadir una nueva página o colección escalable (Portfolio, Juegos, Anime/Manga, Música, etc.) respetando SOLID, PostgreSQL JSONB y el Design System Crimson Archive.
---

# Skill: Crear Nuevo Módulo Escalable (`new-module`)

Usa este procedimiento paso a paso cada vez que el usuario pida agregar una nueva sección o página pública a la plataforma.

## Paso 1: Definir el Esquema de Datos
1. Revisar `docs/DATABASE_SCHEMA.md` para reutilizar tablas existentes cuando aplique (por ejemplo, `skills` para Portfolio).
2. Diseñar los nuevos modelos en `backend/app/modules/<modulo>/models.py` incluyendo:
   * `id` (`UUID`), `display_order` (`Integer`), `created_at`, `updated_at`.
   * Textos visibles en `JSONB` (`{"es": "..."}`).
   * Columna `extra_metadata` (`JSONB`, default `{}`) para extensibilidad.
   * URLs de imágenes apuntando a MinIO y videos largos como URL de YouTube.
3. Crear la migración con Alembic (`alembic revision --autogenerate -m "add_<modulo>"`) y verificarla.

## Paso 2: Implementar Backend (Arquitectura Limpia)
1. Crear la carpeta `backend/app/modules/<modulo>/` con:
   * `models.py`
   * `schemas.py` (Pydantic v2)
   * `repository.py` (consultas async SQLAlchemy)
   * `service.py` (reglas de negocio)
   * `router.py` (`GET` público; `POST/PATCH/DELETE` protegidos con `Depends(require_admin_session)`)
2. Registrar el router en `backend/app/main.py` bajo `/api/v1/<modulo>`.
3. Escribir tests clave en `backend/tests/test_<modulo>.py` verificando lectura pública y bloqueo `401` en escritura sin candado.

## Paso 3: Implementar Frontend (Crimson Archive UI)
1. Agregar los tipos y llamadas en `frontend/src/lib/api-client.ts`.
2. Crear la carpeta `frontend/src/features/<modulo>/` con:
   * Componentes de vista pública reutilizando `<HudFrame />`, `<SectionHeader />`, `<BrushDivider />` y `<TechBadge />` de `components/hud/`.
   * Modales de edición in-place visibles únicamente cuando `isAdmin === true`.
3. Crear la ruta en `frontend/src/app/<modulo>/page.tsx` siguiendo el diseño vertical editorial de `docs/DESIGN_SYSTEM.md`.
4. Añadir el enlace `[ NOMBRE ]` en la barra de navegación (`Navbar`) respetando el indicador de rombo activo `◆`.

## Paso 4: Verificación Final
1. Ejecutar `ruff check .` y `pytest` en `backend/`.
2. Ejecutar `pnpm lint` y `pnpm tsc --noEmit` en `frontend/`.
3. Confirmar que el nuevo módulo se ve bien en desktop y mobile sin romper el CV ni módulos previos.