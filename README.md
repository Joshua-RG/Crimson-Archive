# Crimson Archive

Plataforma personal modular y archivo editorial interactivo: CV público (`/`) y Portfolio de proyectos (`/portfolio`) con visor multimedia extensible (YouTube y galería en MinIO), filtrado por etiquetas tecnológicas, edición en vivo protegida por candado global, almacenamiento S3-compatible y base preparada para colecciones personales y futuras capacidades de IA con `pgvector`.

## 1. Arquitectura y Stack Tecnológico

- **Frontend:** Next.js (App Router) + TypeScript strict + Tailwind CSS v4 + shadcn/ui + Lucide Icons.
- **Backend:** FastAPI (Python 3.12) + Pydantic v2 + SQLAlchemy 2.0 Async + Alembic.
- **Base de Datos:** PostgreSQL 16 con extensión `pgvector`.
- **Almacenamiento Media:** MinIO S3-compatible (`pgsty/minio`) desacoplado mediante `StorageServiceProtocol` (DIP).
- **Seguridad:** Autenticación de propietario único por clave maestra Argon2id, sesión JWT en cookie `HttpOnly` (`SameSite=Lax`, flag `Secure` configurable) y rate limiting por IP en `/api/v1/auth/unlock` (5 intentos cada 15 minutos).
- **Infraestructura:** Docker Compose con perfil opcional `tunnel` (`cloudflare/cloudflared`) y scripts opcionales de sincronización multi-dispositivo en Google Drive vía `rclone` (`scripts/`).

Documentación de arquitectura y diseño en `docs/`:
- `docs/DESIGN_SYSTEM.md`
- `docs/ARCHITECTURE.md`
- `docs/DATABASE_SCHEMA.md`
- `docs/API_CONTRACT.md`
- `docs/CV_IMPLEMENTATION_PLAN.md`
- `docs/PORTFOLIO_IMPLEMENTATION_PLAN.md`

## 2. Requisitos Previos y Arranque Local

Requisitos:
- Docker Desktop (o Docker Engine + Docker Compose v2).
- Git.

Paso a paso:

1. Crea tu archivo `.env` a partir de la plantilla:
   ```powershell
   Copy-Item .env.example .env
   ```
   Edita `.env` con tus contraseñas locales y un `JWT_SECRET_KEY` aleatorio de al menos 32 caracteres.

2. Construye y levanta los servicios principales (`postgres`, `minio`, `minio-init`, `backend`, `frontend`):
   ```powershell
   docker compose --env-file .env -f docker/docker-compose.yml up -d --build
   ```

3. Ejecuta las migraciones de base de datos y las cargas iniciales idempotentes (CV y Portfolio):
   ```powershell
   docker compose -f docker/docker-compose.yml exec backend alembic upgrade head
   docker compose -f docker/docker-compose.yml exec backend python -m app.seeds.seed_cv
   docker compose -f docker/docker-compose.yml exec backend python -m app.seeds.seed_portfolio
   ```

4. Genera el hash Argon2id de tu clave maestra y pégalo en `.env`:
   ```powershell
   docker compose -f docker/docker-compose.yml exec backend python -m app.scripts.hash_passphrase
   ```
   Copia la línea generada (`ADMIN_PASSPHRASE_HASH='$argon2id$...'` conservando las comillas simples) en `.env` y reinicia el backend:
   ```powershell
   docker compose --env-file .env -f docker/docker-compose.yml up -d --force-recreate backend
   ```

Servicios locales disponibles:
- **Frontend (CV):** `http://localhost:3000`
- **Frontend (Portfolio):** `http://localhost:3000/portfolio`
- **Backend Healthcheck:** `http://localhost:8000/api/v1/health`
- **Backend CV API:** `http://localhost:8000/api/v1/cv`
- **Backend Portfolio API:** `http://localhost:8000/api/v1/portfolio`
- **Backend Swagger (solo `APP_ENV=development`):** `http://localhost:8000/docs`
- **MinIO Console:** `http://localhost:9001`

## 3. Comandos Útiles dentro de Docker

### Base de datos y seeds
```powershell
# Aplicar migraciones
docker compose -f docker/docker-compose.yml exec backend alembic upgrade head

# Ver revisión actual
docker compose -f docker/docker-compose.yml exec backend alembic current

# Ejecutar seeds idempotentes (CV y Portfolio)
docker compose -f docker/docker-compose.yml exec backend python -m app.seeds.seed_cv
docker compose -f docker/docker-compose.yml exec backend python -m app.seeds.seed_portfolio
```

### Calidad y pruebas de Backend
```powershell
docker compose -f docker/docker-compose.yml exec backend ruff check .
docker compose -f docker/docker-compose.yml exec backend ruff format --check .
docker compose -f docker/docker-compose.yml exec backend pytest -v
```

### Calidad y build de Frontend
```powershell
docker build --target builder -f docker/frontend.Dockerfile -t crimson-archive-frontend-check frontend
docker run --rm crimson-archive-frontend-check sh -c "pnpm lint && pnpm tsc --noEmit && npx prettier --check --end-of-line auto ."
docker rmi crimson-archive-frontend-check
```

## 4. Sincronización Multi-Dispositivo con Google Drive (`rclone`)

Permite trabajar desde varias PCs o laptops manteniendo sincronizados **PostgreSQL** (CV, Portfolio y ediciones en vivo) y **MinIO** (foto de perfil, CV en PDF, logos, certificados y capturas de proyectos), sin tocar el código de la aplicación ni exponer credenciales en Git.

Estructura en Google Drive (`gdrive:CrimsonArchive-Backups/`):
- `latest/`: respaldo activo (`db.sql`, `media/` y `manifest.json` con checksums SHA-256).
- `previous/`: 1 copia de seguridad de la versión inmediatamente anterior (rotada automáticamente antes de cada subida).

### 4.1 Configuración inicial en una PC (una sola vez)

1. Instala `rclone` (en Windows):
   ```powershell
   winget install Rclone.Rclone
   ```
   Cierra y vuelve a abrir PowerShell para recargar `PATH`.

2. Conecta `rclone` a tu cuenta de Google Drive eligiendo cualquiera de estas dos vías:
   - **PC nueva (opción rápida):** copia tu archivo `rclone.conf` de forma privada desde tu otra PC a `%APPDATA%\rclone\rclone.conf`.
   - **Configuración nueva:** ejecuta `rclone config`, crea un remoto llamado `gdrive` de tipo `drive` con tu `client_id` y `client_secret` de Google Cloud Console (tipo *Aplicación de escritorio*, API `Google Drive API` habilitada), `scope = 1`, autentica en el navegador y crea la carpeta:
     ```powershell
     rclone mkdir gdrive:CrimsonArchive-Backups
     rclone lsd gdrive:
     ```
   Las credenciales OAuth quedan únicamente en tu `rclone.conf` local. En `.env` solo se definen las variables no sensibles:
   ```env
   GDRIVE_RCLONE_REMOTE=gdrive
   GDRIVE_BACKUP_FOLDER=CrimsonArchive-Backups
   ```

### 4.2 Uso diario ("al entrar" y "al salir")

Ejecuta los lanzadores `.cmd` desde la raíz del proyecto en PowerShell o CMD, o haciendo doble clic desde el Explorador de Windows (en ese caso la ventana espera una tecla al finalizar para que puedas leer el resultado):

```powershell
# Al empezar a trabajar: levanta Docker, revisa Google Drive y restaura si hay cambios
.\scripts\start.cmd

# Al terminar de trabajar: sube cambios (si hubo) rotando latest -> previous y detiene Docker
.\scripts\stop.cmd
```

Comandos adicionales disponibles:
```powershell
# Reconstruir imagenes Docker y sincronizar al iniciar (util tras hacer git pull con cambios de codigo)
.\scripts\start.cmd -Build

# Sincronizar manualmente sin apagar ni encender Docker
.\scripts\sync-pull.cmd
.\scripts\sync-push.cmd
```

Protecciones integradas:
- **Sin cambios:** calcula SHA-256 determinista de `pg_dump` y de los archivos en `media/`; si no cambió nada, no sube ni sobrescribe nada.
- **Detección de conflictos:** si existen cambios locales sin subir y Google Drive tiene otra versión distinta, muestra fecha y equipo origen y pide confirmación explícita `[s/N]` antes de sobrescribir.
- **Respaldo local de emergencia:** antes de cualquier restauración (`sync-pull`), guarda una copia local de seguridad en `.sync-state/emergency-backup/` (ignorado por Git).

### 4.3 Levantar el proyecto en otra PC con todos tus datos

Requisitos en la nueva PC: **Git**, **Docker Desktop** y **`rclone`**.

1. Clona el repositorio y entra en la carpeta:
   ```powershell
   git clone https://github.com/Joshua-RG/Crimson-Archive.git
   cd Crimson-Archive
   ```
2. Crea `.env` desde `.env.example` (o copia tu `.env` de forma privada) con tus contraseñas locales, `JWT_SECRET_KEY`, `ADMIN_PASSPHRASE_HASH` y las variables `GDRIVE_*`.
3. Configura `rclone` (copiando tu `rclone.conf` privado a `%APPDATA%\rclone\rclone.conf` o corriendo `rclone config`).
4. Ejecuta el arranque sincronizado:
   ```powershell
   .\scripts\start.cmd -Build
   ```
   Como es la primera vez en esa PC, `sync-pull` detectará el respaldo en Google Drive y te pedirá confirmación para restaurar automáticamente PostgreSQL y todo el bucket `media` de MinIO (no hace falta correr migraciones ni seeds manualmente).

## 5. Exposición Pública con Cloudflare Tunnel (`--profile tunnel`)

El perfil `tunnel` es opcional: el arranque normal nunca requiere Cloudflare ni token. Cuando desees exponer la aplicación con HTTPS automático desde tu laptop sin abrir puertos en el router:

1. En **Cloudflare Zero Trust > Networks > Tunnels**, crea un túnel y copia su token en `.env`:
   ```env
   CLOUDFLARE_TUNNEL_TOKEN=tu_token_de_cloudflare
   ```

2. Configura estas rutas en **Public Hostnames** del túnel (apuntando a los nombres internos de Docker):
   - `tudominio.com` (path `/api/*`) -> `http://backend:8000`
   - `tudominio.com` (sin path / raíz) -> `http://frontend:3000`
   - `media.tudominio.com` -> `http://minio:9000`

   Usar el mismo dominio raíz (`tudominio.com` y `tudominio.com/api/v1`) mantiene cookies `HttpOnly` `SameSite=Lax` como same-origin en todos los navegadores.

3. Actualiza las variables de producción HTTPS en `.env`:
   ```env
   APP_ENV=production
   COOKIE_SECURE=true
   CORS_ORIGINS=https://tudominio.com
   NEXT_PUBLIC_API_URL=https://tudominio.com/api/v1
   MINIO_PUBLIC_URL=https://media.tudominio.com
   ```

4. Reconstruye `frontend` (para incrustar `NEXT_PUBLIC_API_URL`) y levanta el stack con el perfil `tunnel`:
   ```powershell
   docker compose --env-file .env -f docker/docker-compose.yml --profile tunnel up -d --build
   ```

## 6. Migración Futura a VPS y Cloudflare R2 / AWS S3

El proyecto está desacoplado por variables de entorno y contenedores para migrar sin modificar código:

- **VPS (Hetzner, DigitalOcean, Railway, etc.):**
  1. Copia el repositorio y tu `.env` de producción al servidor.
  2. Exporta la base de datos local con `pg_dump` desde el contenedor `postgres` y restáurala en el VPS:
     ```powershell
     docker compose -f docker/docker-compose.yml exec -T postgres pg_dump -U crimson crimson_archive > backup.sql
     ```
  3. Levanta con `docker compose --env-file .env -f docker/docker-compose.yml up -d --build` (con `--profile tunnel` o detrás de Caddy/Nginx).

- **Cloudflare R2 o AWS S3:**
  El módulo `media` depende exclusivamente de `StorageServiceProtocol` (`backend/app/core/storage/interface.py`). Para migrar desde MinIO local a R2/S3 basta con sincronizar el bucket `media` y actualizar en `.env`:
  - `MINIO_ENDPOINT` (endpoint S3 de R2/AWS)
  - `MINIO_PUBLIC_URL` (dominio público o CDN del bucket)
  - `MINIO_ROOT_USER` / `MINIO_ROOT_PASSWORD` (Access Key ID y Secret Access Key)
  - `MINIO_BUCKET` y `MINIO_REGION` (en Cloudflare R2 usar `auto`)
