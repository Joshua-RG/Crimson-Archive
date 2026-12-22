# GEMINI.md — Reglas Permanentes del Proyecto (Crimson Archive)

Este archivo define las reglas innegociables que todo agente debe seguir al generar, modificar o revisar código en este repositorio.

## 1. Documentos de Referencia Obligatoria
Antes de implementar cualquier cambio, respeta estrictamente:
1. `docs/DESIGN_SYSTEM.md` — Paleta, tipografías, componentes HUD y reglas visuales.
2. `docs/ARCHITECTURE.md` — Estructura del monorepo, SOLID, seguridad y Docker.
3. `docs/DATABASE_SCHEMA.md` — Convenciones de tablas, `JSONB` bilingüe y `extra_metadata`.
4. `docs/API_CONTRACT.md` — Rutas REST, autenticación por cookie y manejo de errores.
5. `docs/CV_IMPLEMENTATION_PLAN.md` — Pipeline paso a paso por commits para el módulo CV.

## 2. Estándar de Código Limpio, Comentarios y Formato
* **Código autoexplicativo:** Usa nombres claros y descriptivos para variables, funciones, clases y archivos. No escribas código críptico que requiera explicaciones largas.
* **Comentarios mínimos y útiles:** No comentes código obvio (el *qué*). Agrega comentarios breves **solo** cuando sea necesario explicar una decisión técnica no obvia (el *por qué*), una restricción de negocio o una configuración crítica.
* **Sin caracteres extraños ni emoticonos:** Prohibido usar emojis, emoticonos, adornos ASCII (`===`, `***`, `---`) o símbolos decorativos dentro del código fuente, comentarios, logs del servidor o mensajes de commit. Los comentarios deben ser texto plano, directo y sencillo.
* **Formato estándar de la industria:**
  * **Backend (Python):** PEP 8 estricto, formateado y validado con `Ruff` (`ruff format` y `ruff check`), tipado completo con `type hints` y docstrings sobrios solo en módulos/interfaces clave.
  * **Frontend (TypeScript/React):** TypeScript en modo `strict`, formateado con `Prettier` y validado con `ESLint`, componentes pequeños y funcionales.
  * **Git:** Mensajes en formato **Conventional Commits** (`chore:`, `feat:`, `fix:`, `docs:`, `test:`), en inglés técnico conciso y sin emojis.

## 3. Reglas de Arquitectura y Principios SOLID
* **Separación estricta en Backend (`backend/app/modules/<modulo>/`):**
  * `router.py`: Solo maneja HTTP, dependencias (`require_admin_session`) y códigos de estado. Cero lógica de negocio ni queries SQL.
  * `service.py`: Lógica de negocio y orquestación.
  * `repository.py`: Único lugar con consultas SQLAlchemy.
  * `schemas.py`: DTOs estrictos en Pydantic v2.
* **Inversión de Dependencias (DIP):** Nunca importar `boto3` o el cliente de MinIO directamente en routers o servicios; usar siempre la interfaz `StorageProvider` en `app/core/storage/interface.py`.
* **Frontend Modular:** Los primitives en `frontend/src/components/hud/` deben ser puros y reutilizables (sin `fetch`). Toda comunicación con el backend pasa por `frontend/src/lib/api-client.ts`.

## 4. Reglas de Base de Datos e i18n
* Toda columna de texto visible al usuario usa `JSONB` con formato `{"es": "..."}` (preparado para `"en"`).
* Cualquier cambio en modelos ORM requiere generar una migración limpia con **Alembic**; nunca modificar tablas manualmente.
* Los scripts de seed deben ser **100% idempotentes**.

## 5. Reglas de Seguridad
* Todas las rutas `POST`, `PUT`, `PATCH` y `DELETE` (excepto `/auth/unlock`) deben exigir `Depends(require_admin_session)`.
* Nunca guardar tokens JWT en `localStorage` ni `sessionStorage`; usar exclusivamente cookies `HttpOnly`.
* Nunca hardcodear secretos, contraseñas ni credenciales de MinIO/Postgres; leer todo desde variables de entorno (`.env`).
* Validar siempre tipo MIME y tamaño antes de subir archivos a MinIO.

## 6. Reglas de UI y Diseño
* Aplicar fielmente `docs/DESIGN_SYSTEM.md`: fondo pergamino `#F4EFE6`, tinta `#1C1917`, acento carmesí `#9E1B1B`, fuentes `Cinzel`, `Inter` y `JetBrains Mono`.
* Prohibido usar colores hexadecimales sueltos en componentes (usar variables CSS/tokens Tailwind), bordes muy redondeados (`rounded-xl`, `rounded-2xl`) o degradados genéricos.
* Toda nueva página debe mantener el ritmo vertical editorial y reutilizar `<HudFrame />`, `<SectionHeader />`, `<BrushDivider />` y `<TechBadge />`.

## 7. Control de Calidad y Flujo por Commits
* **Ejecutar un solo commit a la vez:** Al trabajar sobre un plan por commits, implementa únicamente el commit solicitado, ejecuta sus verificaciones y **detente** para que el usuario revise y apruebe antes de pasar al siguiente.
* **Definition of Done:**
  * Backend: `ruff check .`, `ruff format --check .` y `pytest` en verde.
  * Frontend: `pnpm lint` y `pnpm tsc --noEmit` sin errores.
  * Docker: `docker compose up` operativo sin fallos.