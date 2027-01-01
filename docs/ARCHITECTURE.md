# Arquitectura del Sistema — Crimson Archive Platform

> **Propósito:** Definir la arquitectura técnica, estructura de carpetas, principios SOLID, estrategia de despliegue con Docker y modelo de seguridad. Todo módulo actual (CV) y futuro (Portfolio, Juegos, Anime, Música, Agente IA) debe seguir exactamente estas reglas.

## 1. Stack Tecnológico Oficial

| Capa | Tecnología | Rol |
| :--- | :--- | :--- |
| **Frontend** | Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui | Interfaz pública SSR/CSR y modo edición in-place. |
| **Backend API** | FastAPI (Python 3.12+) + Pydantic v2 + SQLAlchemy 2.0 (Async) | API REST desacoplada, validación estricta y futura capa de IA. |
| **Base de Datos** | PostgreSQL 16 + extensión `pgvector` | Almacenamiento relacional centralizado + soporte vectorial futuro. |
| **Migraciones** | Alembic | Evolución controlada y reversible del esquema de BD. |
| **Almacenamiento Media** | MinIO (S3-compatible) | Almacenamiento local de imágenes y PDF del CV; migrable a R2/S3. |
| **Videos Largos** | YouTube (embebido) | Solo se guarda el enlace en BD; se renderiza en visor embebido. |
| **Contenedores y Red** | Docker Compose + Cloudflare Tunnel (`cloudflared`) | Entorno reproducible y exposición pública HTTPS desde laptop/VPS. |
| **Calidad** | Ruff + Pytest (Backend) / ESLint + TypeScript strict (Frontend) | Control de calidad automatizado. |

---

## 2. Estructura del Monorepo

```text
crimson-archive/
├── .agents/
│   └── skills/
│       └── new_module/
│           └── SKILL.md            # Protocolo para añadir Portfolio, Juegos, etc.
├── docs/
│   ├── DESIGN_SYSTEM.md            # Manual visual y tokens UI
│   ├── ARCHITECTURE.md             # Este documento
│   ├── DATABASE_SCHEMA.md          # Esquema PostgreSQL y seeds iniciales
│   ├── API_CONTRACT.md             # Contrato REST y seguridad
│   ├── CV_IMPLEMENTATION_PLAN.md   # Plan por commits del módulo CV
│   └── PORTFOLIO_IMPLEMENTATION_PLAN.md # Plan por commits del módulo Portfolio
├── docker/
│   ├── backend.Dockerfile
│   ├── frontend.Dockerfile
│   └── docker-compose.yml          # Orquestación local y producción
├── scripts/
│   ├── start.cmd / start.ps1       # Arranque Docker + pull desde Google Drive
│   ├── stop.cmd / stop.ps1         # Push a Google Drive + apagado Docker
│   ├── sync-pull.cmd / .ps1        # Descarga y restauración de PostgreSQL + MinIO
│   ├── sync-push.cmd / .ps1        # Snapshot y subida a Google Drive (latest + previous)
│   └── sync-common.ps1             # Utilidades compartidas (pg_dump, mc mirror, checksums)
├── backend/
│   ├── alembic/                    # Migraciones de BD
│   ├── app/
│   │   ├── main.py                 # Punto de entrada FastAPI
│   │   ├── core/
│   │   │   ├── config.py           # Variables de entorno (Pydantic Settings)
│   │   │   ├── database.py         # Engine Async SQLAlchemy + sesión
│   │   │   ├── security.py         # Argon2id, JWT HttpOnly, rate limit
│   │   │   └── storage/
│   │   │       ├── interface.py    # Protocol StorageProvider (DIP - SOLID)
│   │   │       └── s3_storage.py   # Implementación MinIO / Cloudflare R2 / S3
│   │   ├── shared/                 # Tipos base (LocalizedText, BaseSchema)
│   │   ├── modules/
│   │   │   ├── auth/               # Candado de edición (/api/v1/auth/unlock, /lock, /status)
│   │   │   ├── media/              # Subida y borrado de imágenes/PDF
│   │   │   ├── cv/                 # Módulo CV: Perfil, Experiencia, Educación, etc.
│   │   │   │   ├── router.py       # Capa HTTP (delgada)
│   │   │   │   ├── service.py      # Lógica de negocio
│   │   │   │   ├── repository.py   # Consultas SQLAlchemy
│   │   │   │   ├── models.py       # Modelos ORM
│   │   │   │   └── schemas.py      # DTOs Pydantic v2
│   │   │   └── portfolio/          # Módulo Portfolio: Proyectos, media_items y skills
│   │   └── seeds/
│   │       ├── seed_cv.py          # Carga idempotente del CV inicial
│   │       └── seed_portfolio.py   # Carga idempotente de proyectos iniciales
│   ├── tests/                      # Tests clave con Pytest
│   └── pyproject.toml              # Dependencias y config de Ruff/Pytest
├── frontend/
│   ├── src/
│   │   ├── app/                    # Rutas Next.js App Router
│   │   │   ├── layout.tsx          # Fuentes, textura pergamino, Navbar
│   │   │   ├── page.tsx            # Página principal: CV
│   │   │   └── portfolio/
│   │   │       └── page.tsx        # Página Portfolio en zigzag
│   │   ├── components/
│   │   │   ├── ui/                 # Primitives shadcn/ui
│   │   │   └── hud/                # HudFrame, BrushDivider, SectionHeader, TechBadge
│   │   ├── features/
│   │   │   ├── auth-lock/          # Botón candado, modal clave, contexto de edición
│   │   │   ├── cv/                 # Secciones del CV + modales de edición in-place
│   │   │   └── portfolio/          # Vista zigzag, visor multimedia extensible y editor CRUD
│   │   └── lib/
│   │       ├── api-client.ts       # Cliente HTTP tipado hacia FastAPI
│   │       └── i18n.ts             # Helper para leer JSONB {"es": "...", "en": "..."}
│   └── package.json
├── .env.example
└── GEMINI.md                       # Reglas permanentes para Antigravity
```

---

## 3. Principios SOLID y Arquitectura Limpia

Todo código nuevo debe respetar estas reglas:

1. **Single Responsibility (SRP):**
   * `router.py` solo valida HTTP, permisos y delega al `service.py`.
   * `service.py` contiene reglas de negocio y orquestación.
   * `repository.py` solo ejecuta operaciones de base de datos.
   * En Frontend, los componentes de presentación (`components/hud/`) nunca hacen `fetch` directo.
2. **Open/Closed (OCP):**
   * Agregar una nueva página (Portfolio, Juegos, Anime, Música) se hace creando una nueva carpeta dentro de `backend/app/modules/<nombre>/` y `frontend/src/features/<nombre>/`, registrando el router en `main.py` y el enlace en la Navbar sin modificar módulos existentes.
3. **Liskov Substitution & Interface Segregation (LSP / ISP):**
   * Los repositorios y servicios exponen interfaces/contratos específicos y pequeños.
4. **Dependency Inversion (DIP):**
   * El manejo de archivos depende de la abstracción `StorageProvider` (`upload`, `delete`, `get_public_url`). Hoy usa MinIO local; mañana se cambia a Cloudflare R2 o AWS S3 cambiando solo variables de entorno, sin tocar lógica de negocio.

---

## 4. Seguridad: Candado de Edición (Sin Registro de Usuarios)

El sitio es **100% público de lectura (`GET`)**. No existen cuentas de terceros ni registro público.

* **Autenticación de propietario único:** Una clave maestra configurada en `.env` como hash **Argon2id** (`ADMIN_PASSPHRASE_HASH`).
* **Sesión segura:** Al desbloquear el candado (`POST /api/v1/auth/unlock`), FastAPI emite un **JWT firmado** dentro de una cookie `HttpOnly`, `SameSite=Lax` y `Secure` (en HTTPS). El frontend nunca guarda tokens en `localStorage`.
* **Protección contra fuerza bruta:** Rate limiting estricto en `/auth/unlock` (máximo 5 intentos cada 15 minutos por IP).
* **Protección de escritura:** Todos los endpoints `POST`, `PUT`, `PATCH` y `DELETE` requieren la dependencia `Depends(require_admin_session)`.
* **Validación de archivos:** En subida a MinIO se valida tipo MIME real, extensión permitida (`jpg`, `png`, `webp`, `svg`, `pdf`) y tamaño máximo (ej. 5 MB imágenes, 10 MB PDF).

---

## 5. Experiencia de Edición In-Place

Cuando `isAdmin === true`:
1. La barra superior cambia el indicador a `[ MODO EDICIÓN ]` con una línea superior sutil en `--accent-crimson`.
2. Cada sección muestra botones discretos `[ + AGREGAR ]`, `[ EDITAR ]` y `[ ELIMINAR ]` siguiendo `DESIGN_SYSTEM.md`.
3. Al hacer clic, se abre un modal táctico (`<HudFrame />`) con formulario validado (Zod / React Hook Form) que llama a FastAPI y revalida la vista al instante.
4. Un botón global `[ PERFIL Y ARCHIVOS ]` permite actualizar foto, disponibilidad, contacto y subir una nueva versión del CV en PDF.

---

## 6. Docker y Despliegue (Laptop hoy → Nube mañana)

El archivo `docker/docker-compose.yml` levanta:
* `postgres`: imagen `pgvector/pgvector:pg16` con volumen persistente.
* `minio`: imagen `pgsty/minio:latest` (drop-in S3 compatible) con volumen persistente y bucket público de lectura (`media`) inicializado vía `pgsty/mc:latest`.
* `backend`: FastAPI con migraciones automáticas y healthcheck.
* `frontend`: Next.js en modo producción (o dev en desarrollo).
* `cloudflared` (perfil opcional `--profile tunnel`): expone el sitio públicamente con tu dominio y HTTPS automático sin abrir puertos en el router.
* **Sincronización opcional multi-dispositivo (`scripts/` + `rclone`):** exporta e importa snapshots consistentes de PostgreSQL (`pg_dump`) y del bucket `media` de MinIO (`mc mirror`) contra Google Drive (`latest/` + 1 copia previa en `previous/`), con detección de cambios por SHA-256 y protección ante conflictos. No modifica el código de la aplicación web.

**Migración futura a VPS/Nube:** Al estar todo dockerizado y desacoplado por variables de entorno, basta con copiar `docker-compose.yml` + `.env` a cualquier VPS (Hetzner, DigitalOcean, Railway, etc.) y restaurar el dump de PostgreSQL + bucket MinIO/R2.