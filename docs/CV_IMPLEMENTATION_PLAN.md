# Plan de Implementación por Commits — Página CV (MVP)

> **Regla de ejecución para el agente:** Ejecuta **únicamente un commit por turno**. Al terminar las tareas de un commit, ejecuta su bloque de **Verificación**, muestra el resultado al usuario y **espera confirmación explícita** antes de realizar el `git commit` o avanzar al siguiente paso.

---

## Commit 1: Infraestructura base y configuración del monorepo
**Mensaje:** `chore(infra): setup docker compose, env template and project skeletons`

### Tareas
1. Crear `.gitignore` raíz (Python, Node, Next.js, `.env`, volúmenes locales, caches) y `.env.example` con todas las variables documentadas (Postgres, MinIO, JWT, `ADMIN_PASSPHRASE_HASH`, URLs).
2. Crear la estructura base de carpetas en `backend/` (FastAPI mínimo con `pyproject.toml`, config de `Ruff` y `Pytest`) y `frontend/` (Next.js App Router + TypeScript strict + Tailwind CSS + ESLint/Prettier).
3. Crear `docker/backend.Dockerfile`, `docker/frontend.Dockerfile` y `docker/docker-compose.yml` con:
   * `postgres` (`pgvector/pgvector:pg16` con volumen persistente y healthcheck).
   * `minio` (con volumen persistente e inicialización automática del bucket público `media`).
   * `backend` (FastAPI conectado a Postgres y MinIO).
   * `frontend` (Next.js conectado al backend).
4. Implementar `GET /api/v1/health` verificando conexión a FastAPI, PostgreSQL y MinIO.

### Verificación obligatoria
* `docker compose -f docker/docker-compose.yml up -d --build` levanta los 4 servicios sin errores.
* `GET http://localhost:8000/api/v1/health` responde `200 OK` con estado saludable de DB y MinIO.
* `http://localhost:3000` renderiza la página base de Next.js.

---

## Commit 2: Capa core del backend, modelos ORM, migración Alembic y seed del CV
**Mensaje:** `feat(cv-db): add sqlalchemy models, pgvector migration and idempotent cv seed`

### Tareas
1. Implementar `backend/app/core/config.py` (Pydantic Settings) y `backend/app/core/database.py` (SQLAlchemy 2.0 Async).
2. Crear tipos compartidos en `backend/app/shared/` (`LocalizedText` en `JSONB`, mixins de UUID y auditoría `created_at`/`updated_at`).
3. Implementar los modelos ORM en `backend/app/modules/cv/models.py` según `docs/DATABASE_SCHEMA.md`: `profile`, `experiences`, `skills`, `experience_skills`, `educations`, `certifications`, `languages`, `interests`.
4. Configurar Alembic y generar la migración inicial incluyendo `CREATE EXTENSION IF NOT EXISTS vector;`.
5. Implementar `backend/app/seeds/seed_cv.py` (idempotente) con todos los datos reales del CV de Andrés Joshua Rodríguez Guerrero (corrigiendo `n8n` en Corte Superior).

### Verificación obligatoria
* Ejecutar migración dentro del contenedor: `alembic upgrade head` sin errores.
* Ejecutar `seed_cv.py` dos veces seguidas y confirmar que no duplica registros.
* Verificar con consulta SQL en Postgres que todas las tablas tienen los datos esperados.
* `ruff check .` y `ruff format --check .` en verde.

---

## Commit 3: API de lectura pública del CV y tests base
**Mensaje:** `feat(cv-api): add public read endpoints and pytest coverage`

### Tareas
1. Implementar `schemas.py` (Pydantic v2), `repository.py`, `service.py` y `router.py` en `backend/app/modules/cv/` respetando estrictamente SOLID.
2. Exponer los endpoints públicos (`GET`) definidos en `docs/API_CONTRACT.md`:
   * `GET /api/v1/cv` (lectura agregada optimizada para SSR).
   * `GET /api/v1/cv/profile` y los listados de `experiences`, `educations`, `certifications`, `skills`, `languages`, `interests`.
3. Implementar manejo global y uniforme de errores (`{"error": {"code", "message", "details"}}`).
4. Escribir tests en `backend/tests/test_cv_read.py` con Pytest validando estructura, orden (`display_order`) y datos del seed.

### Verificación obligatoria
* `GET http://localhost:8000/api/v1/cv` devuelve el JSON completo con todos los bloques ordenados.
* `pytest` pasa al 100%.
* `ruff check .` y `ruff format --check .` en verde.

---

## Commit 4: Candado de edición (seguridad), almacenamiento MinIO y endpoints de escritura
**Mensaje:** `feat(auth-media): add edit lock security, s3 storage provider and cv write endpoints`

### Tareas
1. Implementar `backend/app/core/security.py`: verificación Argon2id, generación/validación de JWT en cookie `HttpOnly` (`SameSite=Lax`), dependencia `require_admin_session` y rate limiting en `/auth/unlock` (5 intentos / 15 min).
2. Implementar módulo `backend/app/modules/auth/` (`POST /unlock`, `POST /lock`, `GET /status`) y script utilitario simple para generar el hash Argon2id de la clave maestra.
3. Implementar `StorageProvider` (`interface.py`) y su implementación `s3_storage.py` (MinIO) siguiendo DIP, más el módulo `backend/app/modules/media/` (`POST /upload` con validación de MIME/tamaño y `DELETE /`).
4. Agregar endpoints `PATCH /api/v1/cv/profile` y `POST`/`PATCH`/`DELETE` en todos los recursos del CV protegidos con `Depends(require_admin_session)`.
5. Escribir tests en `backend/tests/test_auth_and_write.py` validando: rechazo `401` sin sesión, login correcto con cookie, escritura permitida con sesión y rechazo de archivos inválidos.

### Verificación obligatoria
* `pytest` pasa todos los tests de seguridad, escritura y lectura.
* Probar en Swagger/curl que un `PATCH` sin cookie devuelve `401` y con cookie guarda el cambio en Postgres.
* `ruff check .` y `ruff format --check .` en verde.

---

## Commit 5: Design System en código y primitives HUD del frontend
**Mensaje:** `feat(ui-core): implement crimson archive design system and hud primitives`

### Tareas
1. Configurar `next/font/google` con `Cinzel`, `Inter` y `JetBrains Mono` en `frontend/src/app/layout.tsx`.
2. Configurar tokens CSS y tema en `globals.css` y Tailwind según `docs/DESIGN_SYSTEM.md` (pergamino `#F4EFE6`, tinta `#1C1917`, carmesí `#9E1B1B`, overlay sutil de textura de papel).
3. Instalar e inicializar `shadcn/ui` adaptado a bordes rectos (`rounded-[2px]`) y paleta del Design System.
4. Crear primitives reutilizables en `frontend/src/components/hud/`:
   * `HudFrame.tsx` (escuadras en L carmesí en esquinas).
   * `BrushDivider.tsx` (divisor SVG de pincelada carmesí).
   * `SectionHeader.tsx` (patrón `01 // TÍTULO` + divisor).
   * `TechBadge.tsx` y `Navbar.tsx` (monograma, enlaces `[ CV ]`, `[ PORTFOLIO ]`, espacio para candado e idioma).
5. Crear `frontend/src/lib/api-client.ts` (cliente HTTP tipado con soporte `credentials: "include"`) y `frontend/src/lib/i18n.ts` (helper para leer `JSONB`).

### Verificación obligatoria
* `pnpm lint` y `pnpm tsc --noEmit` sin errores.
* La app carga en `http://localhost:3000` mostrando la Navbar, tipografías y fondo pergamino sin errores de consola.

---

## Commit 6: Página pública completa del CV conectada a la API
**Mensaje:** `feat(cv-ui): build public cv page connected to fastapi backend`

### Tareas
1. Implementar la página principal `frontend/src/app/page.tsx` consumiendo `GET /api/v1/cv` (SSR) y fiel a `docs/DESIGN_SYSTEM.md` y `docs/ui-reference-cv.jpeg`.
2. Construir las secciones modulares en `frontend/src/features/cv/components/`:
   * Hero vertical editorial (nombre con iniciales carmesí, titular, disponibilidad con rombo `◆`, botón de descarga PDF, retrato con retícula HUD y barra de contacto).
   * `01 // DOSSIER / SOBRE MÍ` (en `<HudFrame />`).
   * `02 // EXPERIENCIA PROFESIONAL` (timeline vertical con nodos dobles carmesí, logos, logros y `TechBadge`).
   * `03 // EDUCACIÓN`.
   * `04 // CERTIFICACIONES` (grid de tarjetas con distinciones destacadas y enlaces verificables).
   * `05 // SISTEMA DE HABILIDADES E IDIOMAS` (agrupadas por categoría + idiomas).
   * `06 // INTERESES PERSONALES` (tarjetas puente con `<HudFrame />`).
   * Cierre / Footer sobrio.
3. Verificar diseño responsive (desktop y móvil).

### Verificación obligatoria
* `http://localhost:3000` muestra todos los datos reales desde PostgreSQL con el diseño fiel a la referencia.
* Revisar vista Desktop y Mobile en DevTools sin desbordamientos horizontales.
* `pnpm lint` y `pnpm tsc --noEmit` sin errores.

---

## Commit 7: Candado de edición en vivo y modales CRUD in-place
**Mensaje:** `feat(cv-editor): add edit lock modal, in-place crud forms and media upload`

### Tareas
1. Implementar `frontend/src/features/auth-lock/`: contexto de sesión (`GET /api/v1/auth/status`), botón `[ MODO LECTURA ]` / `[ MODO EDICIÓN ]` en Navbar y modal táctico para ingresar la clave maestra (`POST /unlock` y `POST /lock`).
2. Cuando `isAdmin === true`, mostrar línea superior carmesí y controles discretos (`[ + AGREGAR ]`, `[ EDITAR ]`, `[ ELIMINAR ]`) en cada sección del CV.
3. Implementar modales con formularios validados para:
   * Editar perfil, contacto, disponibilidad y subir/reemplazar foto de avatar y CV en PDF (vía `POST /api/v1/media/upload`).
   * Crear, editar y eliminar Experiencias (con selector de habilidades), Educación, Certificaciones (con subida de imagen de certificado), Habilidades, Idiomas e Intereses.
4. Revalidar la vista automáticamente tras cada cambio.

### Verificación obligatoria
* Sin desbloquear el candado no aparece ningún control de edición.
* Al ingresar la clave correcta se habilitan los botones; editar un campo, subir una imagen/PDF y recargar la página mantiene los cambios desde PostgreSQL/MinIO.
* Bloquear el candado oculta nuevamente todos los controles.
* `pnpm lint`, `pnpm tsc --noEmit` y `pytest` en verde.

---

## Commit 8: Preparación de despliegue público (Cloudflare Tunnel) y documentación final
**Mensaje:** `chore(deploy): add optional cloudflared profile and runbook readme`

### Tareas
1. Añadir servicio opcional `cloudflared` (usando `profiles: ["tunnel"]`) en `docker/docker-compose.yml` para exponer la app desde la laptop con dominio propio y HTTPS cuando se desee.
2. Crear `README.md` limpio en la raíz con instrucciones breves: cómo generar el hash de clave maestra, levantar con Docker, correr tests/linters y activar el túnel público.

### Verificación obligatoria
* `docker compose -f docker/docker-compose.yml up -d` levanta la app limpia sin requerir el túnel.
* Todo el stack pasa `pytest`, `ruff check`, `pnpm lint` y `pnpm tsc --noEmit`.