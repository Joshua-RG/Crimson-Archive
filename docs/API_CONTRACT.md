# Contrato de API REST — Crimson Archive (`/api/v1`)

> **Propósito:** Definir las rutas HTTP, políticas de acceso (público vs. candado de edición), subida de archivos a MinIO y formato uniforme de respuestas y errores. FastAPI expone además documentación interactiva en `/docs` (OpenAPI/Swagger) solo en entorno de desarrollo.

---

## 1. Convenciones Generales

* **Prefijo base:** `/api/v1`
* **Formato de datos:** `application/json` (excepto subida de archivos en `multipart/form-data`).
* **Lectura pública (`GET`):** Accesible sin autenticación.
* **Escritura protegida (`POST`, `PUT`, `PATCH`, `DELETE`):** Requiere sesión de administrador válida vía cookie `HttpOnly` (`access_token`), validada con `Depends(require_admin_session)`.
* **Formato uniforme de errores:**
```json
{
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "message": "La experiencia solicitada no existe.",
    "details": null
  }
}
```

---

## 2. Módulo de Seguridad (Candado de Edición)

| Método | Ruta | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/unlock` | Público (Rate-limited: 5/15min) | Recibe `{"passphrase": "..."}`, valida contra Argon2id y emite cookie `HttpOnly` JWT. |
| `POST` | `/api/v1/auth/lock` | Admin | Elimina la cookie de sesión y bloquea el modo edición. |
| `GET` | `/api/v1/auth/status` | Público | Devuelve `{"is_admin": true | false}` para que el frontend muestre u oculte los controles de edición. |

---

## 3. Módulo de Multimedia (MinIO / S3)

| Método | Ruta | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/media/upload` | Admin | Recibe archivo (`multipart/form-data`) + `folder` (`avatars`, `logos`, `certificates`, `cv`, `projects`). Valida MIME real y tamaño (5 MB máx. imágenes, 10 MB máx. PDF). Devuelve `{"url": "...", "key": "..."}`. |
| `DELETE` | `/api/v1/media` | Admin | Recibe `{"key": "..."}` y elimina el objeto del bucket a través de `StorageProvider`. |

---

## 4. Módulo CV (MVP)

### 4.1 Lectura Agregada (Optimizada para SSR en Next.js)
| Método | Ruta | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/cv` | Público | Devuelve en una sola respuesta el CV completo: `profile`, `experiences` (con sus `skills`), `educations`, `certifications`, `skills` agrupadas, `languages` e `interests`, ordenados por `display_order`. |

### 4.2 Perfil (Singleton)
| Método | Ruta | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/cv/profile` | Público | Obtiene el perfil principal. |
| `PATCH` | `/api/v1/cv/profile` | Admin | Actualiza parcialmente perfil, bio, contacto, disponibilidad, `avatar_url`, `cv_pdf_url` o `social_links`. |

### 4.3 Recursos Editables (CRUD Estándar)
Todos los siguientes recursos comparten el mismo patrón REST para mantener consistencia total:

* **Experiencias:** `/api/v1/cv/experiences` (acepta `skill_ids: UUID[]` al crear/editar).
* **Educación:** `/api/v1/cv/educations`
* **Certificaciones:** `/api/v1/cv/certifications`
* **Habilidades:** `/api/v1/cv/skills`
* **Idiomas:** `/api/v1/cv/languages`
* **Intereses:** `/api/v1/cv/interests`

| Método | Ruta Patrón | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/cv/{recurso}` | Público | Lista ordenada por `display_order`. |
| `POST` | `/api/v1/cv/{recurso}` | Admin | Crea un nuevo registro (devuelve `201 Created`). |
| `PATCH` | `/api/v1/cv/{recurso}/{id}` | Admin | Actualiza parcialmente un registro existente. |
| `DELETE` | `/api/v1/cv/{recurso}/{id}` | Admin | Elimina el registro (devuelve `204 No Content`). |

---

## 5. Healthcheck del Sistema

| Método | Ruta | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Público | Verifica estado de FastAPI, conexión a PostgreSQL y conectividad con MinIO. Usado por Docker `healthcheck`. |