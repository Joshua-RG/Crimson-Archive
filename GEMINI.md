# GEMINI.md — Reglas Permanentes del Proyecto (Crimson Archive)

Este archivo define las reglas innegociables que todo agente debe seguir al generar, modificar o revisar código en este repositorio.

## 1. Documentos de Referencia Obligatoria
Antes de implementar cualquier cambio, respeta estrictamente:
1. `docs/DESIGN_SYSTEM.md` — Paleta, tipografías, componentes HUD y reglas visuales.
2. `docs/ARCHITECTURE.md` — Estructura del monorepo, SOLID, seguridad y Docker.
3. `docs/DATABASE_SCHEMA.md` — Convenciones de tablas, `JSONB` bilingüe y `extra_metadata`.
4. `docs/API_CONTRACT.md` — Rutas REST, autenticación por cookie y manejo de errores.

## 2. Reglas de Arquitectura y Principios SOLID
* **Separación estricta en Backend (`backend/app/modules/<modulo>/`):**
  * `router.py`: Solo maneja HTTP, dependencias (`require_admin_session`) y códigos de estado. Cero lógica de negocio ni queries SQL.
  * `service.py`: Lógica de negocio y orquestación.
  * `repository.py`: Único lugar con consultas SQLAlchemy.
  * `schemas.py`: DTOs estrictos en Pydantic v2.
* **Inversión de Dependencias (DIP):** Nunca importar `boto3` o el cliente de MinIO directamente en routers o servicios; usar siempre la interfaz `StorageProvider` en `app/core/storage/interface.py`.
* **Frontend Modular:** Los primitives en `frontend/src/components/hud/` deben ser puros y reutilizables (sin `fetch`). Toda comunicación con el backend pasa por `frontend/src/lib/api-client.ts`.

## 3. Reglas de Base de Datos e i18n
* Toda columna de texto visible al usuario usa `JSONB` con formato `{"es": "..."}` (preparado para `"en"`).
* Cualquier cambio en modelos ORM requiere generar una migración limpia con **Alembic**; nunca modificar tablas manualmente.
* Los scripts de seed deben ser **100% idempotentes**.

## 4. Reglas de Seguridad
* Todas las rutas `POST`, `PUT`, `PATCH` y `DELETE` (excepto `/auth/unlock`) deben exigir `Depends(require_admin_session)`.
* Nunca guardar tokens JWT en `localStorage` ni `sessionStorage`; usar exclusivamente cookies `HttpOnly`.
* Nunca hardcodear secretos, contraseñas ni credenciales de MinIO/Postgres; leer todo desde variables de entorno (`.env`).
* Validar siempre tipo MIME y tamaño antes de subir archivos a MinIO.

## 5. Reglas de UI y Diseño
* Aplicar fielmente `docs/DESIGN_SYSTEM.md`: fondo pergamino `#F4EFE6`, tinta `#1C1917`, acento carmesí `#9E1B1B`, fuentes `Cinzel`, `Inter` y `JetBrains Mono`.
* Prohibido usar colores hexadecimales sueltos en componentes (usar variables CSS/tokens Tailwind), bordes muy redondeados (`rounded-xl`, `rounded-2xl`) o degradados genéricos.
* Toda nueva página debe mantener el ritmo vertical editorial y reutilizar `<HudFrame />`, `<SectionHeader />`, `<BrushDivider />` y `<TechBadge />`.

## 6. Control de Calidad (Definition of Done)
Antes de dar una tarea por terminada:
* **Backend:** Ejecutar `ruff check .` y `pytest` (verificar que pasen los tests de auth, lectura pública y protección de escritura).
* **Frontend:** Ejecutar `pnpm lint` y `pnpm tsc --noEmit` (cero errores de TypeScript estricto).
* **Docker:** Confirmar que los cambios no rompen el arranque de `docker compose up`.