# Plan de Implementación por Commits — Página Portfolio (`/portfolio`)

> **Regla de ejecución para el agente:** Ejecuta **únicamente un commit por turno** sobre la rama `feat/portfolio-page` (creada desde `main` sin eliminar ramas locales previas). Al terminar las tareas de un commit, ejecuta su bloque de **Verificación obligatoria**, muestra el resultado al usuario y **espera confirmación explícita** antes de realizar el `git commit` o avanzar al siguiente paso.

---

## 1. Decisiones Funcionales y de Arquitectura Cerradas

1. **Disposición visual (`/portfolio`):**
   - Proyectos apilados verticalmente y separados entre sí por `<BrushDivider />` con ritmo editorial espacioso (`space-y-16 md:space-y-20`).
   - En **desktop**, distribución alternada en **zigzag de 2 columnas**:
     - Proyectos pares (`01`, `03`, ...): izquierda descripción y metadatos; derecha visor multimedia.
     - Proyectos impares (`02`, `04`, ...): izquierda visor multimedia; derecha descripción y metadatos.
   - En **móvil**, apilado vertical uniforme (visor arriba, descripción debajo) para mantener lectura natural.
   - Toda la información vive directamente en `/portfolio` (sin subruta de detalle expandido).
2. **Visor multimedia escalable (OCP — SOLID):**
   - Un mismo proyecto puede tener **video de YouTube**, **galería de capturas en MinIO** (renderizada como minicarrusel interactivo) o **ambos a la vez** con selector táctico (`[ VIDEO ]` / `[ GALERÍA ]`).
   - Almacenado en `media_items` (`JSONB`) como arreglo tipado y ordenado (`id`, `type`, `url`, `caption`, `order`, `metadata`).
   - En frontend, un registro desacoplado (`media-registry.tsx`) mapea cada `type` (`"youtube"`, `"image"`) a su componente renderizador, permitiendo incorporar futuros visores (ej. `embed`, `audio`, `pdf`) sin reescribir el contenedor ni migrar la base de datos.
   - Si un proyecto aún no tiene elementos multimedia, renderiza un placeholder geométrico HUD sobrio coherente con `docs/DESIGN_SYSTEM.md`.
3. **Campos de cada proyecto:**
   - Base: `title` (`JSONB`), `subtitle` (`JSONB`), `description` (`JSONB`), `highlights` (lista `JSONB` de 2-4 logros técnicos), `skills` (reutilizando la tabla `skills` existente vía pivote `project_skills`), `media_items` (`JSONB`), `is_featured` (`BOOLEAN`), `display_order` (`INTEGER`) y `extra_metadata` (`JSONB`).
   - Metadato externo único: `github_url` (`TEXT`, opcional).
4. **Cabecera y filtrado:**
   - Encabezado editorial de `/portfolio` con **filtro interactivo por etiqueta tecnológica** alimentado dinámicamente desde las habilidades realmente vinculadas a los proyectos (`available_skills`).
5. **Seguridad y edición in-place:**
   - Lectura 100% pública (`GET /api/v1/portfolio`).
   - Escritura (`POST`, `PATCH`, `DELETE`) protegida por el mismo candado global de edición (`Depends(require_admin_session)` y `useAuthLock()`), reutilizando `POST /api/v1/media/upload` con `folder="projects"` para subir capturas a MinIO.
6. **Proyectos iniciales en el seed (`seed_portfolio.py`):**
   - **UrbanSentinel:** Aplicación web de videovigilancia inteligente en tiempo real para detección y clasificación multietiqueta de violencia física urbana (Forcejeo, Golpe, Patada, No Violencia) con pipeline YOLO11 + Vision Transformers DINOv3 + Temporal Smoother (`83.65% mAP`, `66.98 FPS`, `0.65 s` de latencia), dataset propio (`3,012` clips / `554` videos), FastAPI + WebSockets + React + PostgreSQL + Docker y validación UEQ (`4.17 / 5.00` con 30 operadores). GitHub: `https://github.com/urban-sentinel`.
   - **Clong:** Metrónomo de escritorio para Windows programable y de alta precisión para practicar partituras de piano (`PySide6`, `NumPy`, `sounddevice`), motor de audio a `44,100 Hz` guiado por reloj absoluto de muestras en `float64` (cero drift, `<= 0.011 ms`), 3 timbres sintetizados proceduralmente, compases simples/compuestos, `count-in`, editor drag-and-drop con guardado atómico en JSON, `68` tests con `pytest` y compilación portable (`Clong.exe`) con PyInstaller. GitHub: `https://github.com/Joshua-RG/Clong`.

---

## 2. Esquema de Base de Datos del Módulo Portfolio

Siguiendo `docs/DATABASE_SCHEMA.md` y `.agents/skills/new_module/SKILL.md`:

### Tabla `projects`
| Columna | Tipo | Restricciones | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK (`gen_random_uuid()`) | Identificador único. |
| `slug` | `VARCHAR(120)` | UNIQUE, NOT NULL | Identificador estable para seed idempotente y anclas. |
| `title` | `JSONB` | NOT NULL | Título bilingüe (`{"es": "..."}`). |
| `subtitle` | `JSONB` | NOT NULL | Subtítulo editorial breve (`{"es": "..."}`). |
| `description` | `JSONB` | NOT NULL | Descripción concisa del proyecto (`{"es": "..."}`). |
| `highlights` | `JSONB` | DEFAULT `'[]'` | Lista ordenada de logros técnicos (`[{"es": "..."}]`). |
| `github_url` | `TEXT` | NULL | Enlace al repositorio o organización en GitHub. |
| `media_items` | `JSONB` | DEFAULT `'[]'` | Lista escalable de recursos multimedia (`youtube`, `image`, futuros tipos). |
| `is_featured` | `BOOLEAN` | DEFAULT `false` | Marca visual de proyecto destacado. |
| `display_order` | `INTEGER` | DEFAULT `0` | Orden manual de visualización. |
| `extra_metadata` | `JSONB` | DEFAULT `'{}'` | Metadatos extensibles sin migración inmediata. |
| `created_at` / `updated_at` | `TIMESTAMPTZ` | NOT NULL | Auditoría UTC (vía `TimestampMixin`). |

### Tabla pivote `project_skills`
- `project_id` (`UUID`, FK -> `projects.id` `ON DELETE CASCADE`)
- `skill_id` (`UUID`, FK -> `skills.id` `ON DELETE CASCADE`)
- PK compuesta `(project_id, skill_id)` + `created_at` / `updated_at` (`TimestampMixin`).

*(Nota sobre `skills`: las etiquetas propias de proyectos que no pertenecen al catálogo general del CV —como `PyTorch`, `YOLO`, `Vision Transformers`, `WebSockets`, `PySide6`, `NumPy`, `PortAudio`, `PyInstaller`— se registran en `skills` con `extra_metadata: {"project_tag_only": true}` para que no alteren las 29 habilidades curadas del CV, mientras sí aparecen en las tarjetas y en el filtro del Portfolio).*

---

## 3. Contrato REST (`/api/v1/portfolio`)

| Método | Ruta | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/portfolio` | Público | Devuelve `{"lang", "projects", "available_skills"}` ordenados por `display_order`. Soporta `?lang=es\|en` y filtro opcional `?skill=<nombre>`. |
| `GET` | `/api/v1/portfolio/projects/{id}` | Público | Obtiene un proyecto por UUID (`404 RESOURCE_NOT_FOUND` si no existe). |
| `POST` | `/api/v1/portfolio/projects` | Admin (`require_admin_session`) | Crea un proyecto con `skill_ids` y `media_items` validados (`201 Created`; `409 CONFLICT` si `slug` duplicado). |
| `PATCH` | `/api/v1/portfolio/projects/{id}` | Admin (`require_admin_session`) | Actualiza parcialmente un proyecto, sus `skill_ids` o sus `media_items`. |
| `DELETE` | `/api/v1/portfolio/projects/{id}` | Admin (`require_admin_session`) | Elimina un proyecto (`204 No Content`). |

La subida de capturas reutiliza el endpoint existente `POST /api/v1/media/upload` con `folder="projects"` y `DELETE /api/v1/media`.

---

## Commit 1: Rama `feat/portfolio-page`, modelos ORM, migración Alembic y seed idempotente
**Mensaje:** `feat(portfolio-db): add projects models, alembic migration and idempotent seed`

### Tareas
1. Crear y cambiarse a la rama local `feat/portfolio-page` desde `main` (sin eliminar ninguna rama existente).
2. Implementar `backend/app/modules/portfolio/models.py` con `Project`, `ProjectSkill` y `MediaItemType` reutilizando `UUIDPrimaryKeyMixin`, `TimestampMixin` y la relación muchos-a-muchos con `Skill`.
3. Ajustar el filtro por defecto de `CVRepository.list_skills()` para excluir también registros marcados con `extra_metadata->>'project_tag_only' = 'true'`, manteniendo intacto el catálogo general del CV (29 habilidades).
4. Registrar `portfolio.models` en `backend/alembic/env.py` y crear la migración reversible `backend/alembic/versions/0002_add_portfolio_tables.py` creando `projects` y `project_skills`.
5. Implementar `backend/app/seeds/seed_portfolio.py` (100% idempotente por `slug` y nombre de skill) cargando **UrbanSentinel** y **Clong** con todos sus datos técnicos reales, logros, enlaces de GitHub y etiquetas tecnológicas.

### Verificación obligatoria
- Reconstruir `backend` en Docker y ejecutar `alembic upgrade head` (y comprobar reversibilidad parcial `downgrade -1` -> `upgrade head`).
- Ejecutar `python -m app.seeds.seed_portfolio` dos veces seguidas confirmando `0` duplicados en la segunda ejecución.
- Verificar con consulta SQL en PostgreSQL el conteo exacto de `projects` (2), `project_skills` y que `GET /api/v1/cv/skills` siga devolviendo exactamente 29 habilidades.
- Ejecutar `ruff check .`, `ruff format --check .` y `pytest -v` en verde dentro del contenedor `backend`.

---

## Commit 2: API REST de Portfolio (lectura pública + escritura protegida) y tests Pytest
**Mensaje:** `feat(portfolio-api): add public read and protected write endpoints with pytest coverage`

### Tareas
1. Implementar en `backend/app/modules/portfolio/` siguiendo estrictamente SOLID:
   - `schemas.py`: DTOs Pydantic v2 (`MediaItemInput`, `MediaItemRead`, `ProjectRead`, `ProjectCreate`, `ProjectPatch`, `PortfolioAggregateRead`) con validación estricta de URLs de YouTube (`youtube.com/watch?v=`, `youtu.be/`, `youtube.com/embed/`, `youtube.com/shorts/`) y generación/validación de `slug`.
   - `repository.py`: `PortfolioRepositoryProtocol` y `PortfolioRepository` async SQLAlchemy (`selectinload(Project.skills)`, filtro opcional por etiqueta, búsqueda por `id` y `slug`, CRUD completo).
   - `service.py`: `PortfolioService` con resolución de idioma (`?lang=es|en` con fallback seguro a `"es"`), ordenamiento determinista de `media_items` y `skills`, cálculo de `available_skills`, validación de `skill_ids` y manejo de conflictos (`409`) y recursos inexistentes (`404`).
   - `router.py`: capa HTTP delgada exponiendo `GET /api/v1/portfolio`, `GET /api/v1/portfolio/projects/{id}` y `POST`/`PATCH`/`DELETE` protegidos con `AdminSessionDep` (`Depends(require_admin_session)`).
2. Registrar `portfolio_router` en `backend/app/main.py` bajo `/api/v1`.
3. Escribir `backend/tests/test_portfolio.py` cubriendo:
   - Lectura pública de `/api/v1/portfolio` con los 2 proyectos del seed, `available_skills` y ordenamiento.
   - Filtro por etiqueta (`?skill=PySide6`, `?skill=Python`), fallback de idioma (`?lang=en`) y errores uniformes (`404`, `422`).
   - Bloqueo `401` sin sesión en `POST`, `PATCH` y `DELETE`.
   - Flujo CRUD autenticado completo con validación de `media_items` (YouTube válido/inválido e imágenes), conflicto `409` por `slug` duplicado y limpieza de datos temporales.

### Verificación obligatoria
- Reconstruir `backend` y comprobar en vivo `GET http://localhost:8000/api/v1/portfolio` y `GET http://localhost:8000/api/v1/portfolio?skill=PySide6`.
- Ejecutar `ruff check .`, `ruff format --check .` y `pytest -v` (100% en verde incluyendo CV, Auth, Health y Portfolio).

---

## Commit 3: Página pública `/portfolio` en zigzag, filtro por etiqueta y visor multimedia escalable
**Mensaje:** `feat(portfolio-ui): build zigzag portfolio page with scalable multimedia viewer and tag filter`

### Tareas
1. Extender `frontend/src/lib/api-client.ts` con tipos estrictos y funciones del módulo Portfolio (`fetchPortfolio`, `createProject`, `patchProject`, `deleteProject`).
2. Habilitar el enlace `[ PORTFOLIO ]` en `frontend/src/components/hud/Navbar.tsx` (`disabled: false`, ruta `/portfolio`) conservando el indicador de rombo activo `◆`.
3. Crear la arquitectura modular en `frontend/src/features/portfolio/`:
   - `types.ts` y `service.ts` (lectura SSR y utilidades de parseo de ID de YouTube).
   - `components/viewer/media-registry.tsx`: registro extensible por tipo de media (OCP) para añadir futuros visores sin modificar el contenedor.
   - `components/viewer/YouTubeEmbedRenderer.tsx`: reproductor embebido `aspect-video` (`youtube-nocookie.com/embed/...`) con soporte de múltiples videos si existieran.
   - `components/viewer/ImageCarouselRenderer.tsx`: minicarrusel táctico `aspect-video` con controles anterior/siguiente, contador (`01 / 04`), pie de foto opcional y selector inferior de slides.
   - `components/viewer/EmptyMediaPlaceholder.tsx`: placeholder geométrico HUD cuando el proyecto aún no tiene medios cargados.
   - `components/viewer/ProjectMediaViewer.tsx`: contenedor `<HudFrame />` con cabecera HUD y pestañas `[ VIDEO ]` / `[ GALERÍA ]` cuando el proyecto combina ambos tipos.
   - `components/PortfolioTagFilter.tsx`: barra de filtros tácticos por etiqueta tecnológica (`[ TODOS ]` + etiquetas disponibles).
   - `components/ProjectRow.tsx`: fila alternada izquierda/derecha en desktop (zigzag con `lg:order-*`) y uniforme en móvil, con numeración secuencial (`01 //`, `02 //`), insignia opcional `DESTACADO`, título en `Cinzel`, descripción, viñetas de logros técnicos, `<TechTag />` y botón de GitHub.
   - `components/PortfolioView.tsx` y `components/PortfolioErrorState.tsx`: orquestación de filtros, lista separada por `<BrushDivider />` y estado vacío/error limpio.
4. Crear la ruta SSR `frontend/src/app/portfolio/page.tsx` (`export const dynamic = "force-dynamic"`) consumiendo `GET /api/v1/portfolio`.

### Verificación obligatoria
- Reconstruir `frontend` en Docker y comprobar que `http://localhost:3000/portfolio` responda `200 OK` renderizando **UrbanSentinel** y **Clong** desde PostgreSQL en zigzag, con navegación fluida desde `[ PORTFOLIO ]` en la `Navbar`.
- Validar diseño responsive en desktop y mobile (sin desbordamientos horizontales) y cero errores de hidratación/consola.
- Ejecutar `pnpm build`, `pnpm lint`, `pnpm tsc --noEmit` y `pnpm format:check` en verde.

---

## Commit 4: Edición in-place del Portfolio con candado y gestor multimedia
**Mensaje:** `feat(portfolio-editor): add in-place project crud modal and multimedia manager`

### Tareas
1. Crear `frontend/src/features/portfolio/components/editor/`:
   - `MediaItemsEditor.tsx`: gestor de elementos multimedia que permite añadir enlaces de YouTube, subir capturas a MinIO (`folder="projects"` usando `uploadMediaFile`), editar pie de foto opcional, reordenar (`arriba`/`abajo`) y eliminar elementos de la lista.
   - `ProjectEditorModal.tsx`: modal `<Dialog />` con validación Zod para crear o editar un proyecto completo (título, subtítulo, descripción, `slug`, logros técnicos dinámicos, enlace de GitHub, estado `is_featured`, `display_order`, selector de etiquetas tecnológicas desde `fetchAllSkills(true)` con creación rápida de nueva etiqueta, y `<MediaItemsEditor />`).
   - `PortfolioAdminControls.tsx`: botones discretos (`[ + AGREGAR PROYECTO ]`, `[ EDITAR ]`, `[ ELIMINAR ]`) visibles **únicamente** cuando `isAdmin === true` vía `useAuthLock()`, más confirmación explícita con `<ConfirmDeleteDialog />` y actualización inmediata (`router.refresh()` + notificación táctica).
2. Integrar los controles admin en la cabecera de `/portfolio` y en cada `ProjectRow.tsx`.

### Verificación obligatoria
- Reconstruir `frontend` y verificar:
  - En `[ MODO LECTURA ]` no aparece ningún botón de edición en `/portfolio`.
  - Al desbloquear el candado en la `Navbar` (ya sea desde `/` o desde `/portfolio`), la sesión aplica globalmente en ambas páginas y habilita todos los controles CRUD del Portfolio.
  - Probar crear/editar un proyecto, añadir una URL de YouTube y subir capturas a MinIO (`folder=projects`), comprobar el cambio entre pestañas `[ VIDEO ]` y minicarrusel `[ GALERÍA ]`, recargar la página para validar persistencia y volver a bloquear.
- Ejecutar `pnpm build`, `pnpm lint`, `pnpm tsc --noEmit`, `pnpm format:check` y `pytest -v` en verde.

---

## Commit 5: Sincronización de documentación del repositorio
**Mensaje:** `docs(portfolio): sync schema, api contract and readme for portfolio module`

### Tareas
1. Documentar las tablas `projects` y `project_skills` en `docs/DATABASE_SCHEMA.md`.
2. Documentar las rutas `/api/v1/portfolio` en `docs/API_CONTRACT.md`.
3. Añadir el comando idempotente `seed_portfolio.py` y la ruta `/portfolio` en `README.md`.

### Verificación obligatoria
- Validar que todo el stack Docker levanta y responde `200 OK` en `/`, `/portfolio`, `/api/v1/health`, `/api/v1/cv` y `/api/v1/portfolio`.
- Ejecutar la batería completa de calidad: `ruff check .`, `ruff format --check .`, `pytest -v`, `pnpm build`, `pnpm lint`, `pnpm tsc --noEmit` y `pnpm format:check`.
