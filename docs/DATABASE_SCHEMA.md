# Esquema de Base de Datos — PostgreSQL 16 + pgvector

> **Propósito:** Definir las tablas, relaciones, convenciones de internacionalización (`JSONB`) y extensibilidad para los módulos CV y Portfolio, dejando la base preparada para colecciones personales y el futuro Agente IA.

## 1. Convenciones Globales

1. **Identificadores:** `UUID` (`gen_random_uuid()`) como clave primaria en todas las tablas.
2. **Auditoría:** Todas las tablas incluyen `created_at` y `updated_at` (`TIMESTAMPTZ`, UTC).
3. **Orden manual:** Las listas editables incluyen `display_order` (`INTEGER`, default `0`) para reordenar desde el modo edición.
4. **Internacionalización (`LocalizedText` en `JSONB`):**
   * Formato estándar: `{"es": "Texto en español", "en": "Optional English text"}`.
   * Hoy se llena únicamente la clave `"es"`. El helper del frontend/backend hace fallback automático a `"es"` si falta `"en"`.
5. **Extensibilidad futura sin fricción (`extra_metadata` en `JSONB`):**
   * Las entidades principales incluyen una columna `extra_metadata JSONB DEFAULT '{}'::jsonb` para guardar atributos experimentales antes de decidir si ameritan una migración formal con Alembic.
6. **Preparación para IA:** Activar `CREATE EXTENSION IF NOT EXISTS vector;` en la migración inicial para habilitar embeddings en el futuro módulo de Agente IA.

---

## 2. Tablas del Módulo CV (MVP)

### 2.1 `profile` (Registro único — Singleton)
Almacena identidad, cabecera, "Sobre mí", contacto y enlaces principales.

| Columna | Tipo | Restricciones | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK | Identificador único. |
| `full_name` | `VARCHAR(150)` | NOT NULL | Nombre completo. |
| `headline` | `JSONB` | NOT NULL | Titular profesional (`{"es": "..."}`). |
| `bio_professional` | `JSONB` | NOT NULL | Descripción profesional. |
| `bio_personal` | `JSONB` | NULL | Párrafo personal ("Sobre mí"). |
| `avatar_url` | `TEXT` | NULL | URL de imagen en MinIO. |
| `cv_pdf_url` | `TEXT` | NULL | URL del CV descargable en MinIO. |
| `is_available` | `BOOLEAN` | DEFAULT `true` | Indicador de disponibilidad. |
| `availability_label` | `JSONB` | NOT NULL | Ej. `{"es": "Disponible para oportunidades"}`. |
| `email` | `VARCHAR(150)` | NOT NULL | Correo público. |
| `phone` | `VARCHAR(40)` | NULL | Teléfono público. |
| `location` | `VARCHAR(120)` | NOT NULL | Ej. `Lima, Perú`. |
| `social_links` | `JSONB` | DEFAULT `'[]'` | Lista extensible: `[{"platform": "linkedin", "label": "...", "url": "..."}]`. |
| `extra_metadata` | `JSONB` | DEFAULT `'{}'` | Campos adicionales futuros. |
| `created_at` / `updated_at` | `TIMESTAMPTZ` | NOT NULL | Auditoría. |

---

### 2.2 `experiences` (Experiencia Profesional)

| Columna | Tipo | Restricciones | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK | Identificador único. |
| `company` | `VARCHAR(150)` | NOT NULL | Nombre de la empresa/institución. |
| `company_logo_url` | `TEXT` | NULL | Logo en MinIO. |
| `role` | `JSONB` | NOT NULL | Cargo (`{"es": "..."}`). |
| `start_date` | `DATE` | NOT NULL | Fecha de inicio. |
| `end_date` | `DATE` | NULL | Fecha de fin (`NULL` si es actual). |
| `is_current` | `BOOLEAN` | DEFAULT `false` | Indica si continúa activo. |
| `location` | `VARCHAR(120)` | NULL | Ej. `Lima, Perú` o `Ayacucho (Virtual), Perú`. |
| `achievements` | `JSONB` | DEFAULT `'[]'` | Lista ordenada de logros bilingües: `[{"es": "..."}]`. |
| `display_order` | `INTEGER` | DEFAULT `0` | Orden de visualización. |
| `extra_metadata` | `JSONB` | DEFAULT `'{}'` | Metadatos extensibles. |
| `created_at` / `updated_at` | `TIMESTAMPTZ` | NOT NULL | Auditoría. |

---

### 2.3 `skills` y `experience_skills` (Normalizadas y Reutilizables)
Las habilidades viven en su propia tabla normalizada y se vinculan tanto con `experiences` (`experience_skills`) como con `projects` (`project_skills`).

**Tabla `skills`:**
| Columna | Tipo | Restricciones | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK | Identificador único. |
| `name` | `VARCHAR(100)` | UNIQUE, NOT NULL | Ej. `PostgreSQL`, `FastAPI`, `Power BI`. |
| `category` | `VARCHAR(40)` | NOT NULL | Enum lógico: `language`, `framework`, `database`, `tool_cloud`, `soft_skill`. |
| `display_order` | `INTEGER` | DEFAULT `0` | Orden dentro de su categoría. |
| `extra_metadata` | `JSONB` | DEFAULT `'{}'` | Metadatos opcionales; usa `{"experience_tag_only": true}` o `{"project_tag_only": true}` para etiquetas específicas que se excluyen por defecto del catálogo general de habilidades del CV. |
| `created_at` / `updated_at` | `TIMESTAMPTZ` | NOT NULL | Auditoría. |

**Tabla pivote `experience_skills`:**
* `experience_id` (`UUID`, FK -> `experiences.id` ON DELETE CASCADE)
* `skill_id` (`UUID`, FK -> `skills.id` ON DELETE CASCADE)
* PK compuesta (`experience_id`, `skill_id`) + `created_at` / `updated_at`.

---

### 2.4 `educations` (Educación)

| Columna | Tipo | Restricciones | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK | Identificador único. |
| `institution` | `VARCHAR(180)` | NOT NULL | Ej. `Universidad Peruana de Ciencias Aplicadas (UPC)`. |
| `institution_logo_url` | `TEXT` | NULL | Logo en MinIO. |
| `degree` | `JSONB` | NOT NULL | Ej. `{"es": "Egresado de Ciencias de la Computación"}`. |
| `start_date` | `DATE` | NOT NULL | Fecha de inicio. |
| `end_date` | `DATE` | NULL | Fecha de egreso/fin. |
| `location` | `VARCHAR(120)` | NULL | Ej. `Lima, Perú`. |
| `description` | `JSONB` | NULL | Detalles o menciones opcionales. |
| `display_order` | `INTEGER` | DEFAULT `0` | Orden de visualización. |
| `extra_metadata` | `JSONB` | DEFAULT `'{}'` | Metadatos extensibles. |

---

### 2.5 `certifications` (Cursos y Certificaciones)

| Columna | Tipo | Restricciones | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK | Identificador único. |
| `name` | `JSONB` | NOT NULL | Nombre del curso/certificación. |
| `issuer` | `VARCHAR(150)` | NOT NULL | Entidad emisora (Postgrado UPC, Coursera, etc.). |
| `issuer_logo_url` | `TEXT` | NULL | Logo en MinIO. |
| `issue_date` | `DATE` | NOT NULL | Mes y año de emisión. |
| `distinction` | `JSONB` | NULL | Ej. `{"es": "Primer Puesto — Nota: 20/20"}`. |
| `credential_url` | `TEXT` | NULL | Enlace verificable externo. |
| `certificate_image_url` | `TEXT` | NULL | Imagen/captura del certificado en MinIO. |
| `display_order` | `INTEGER` | DEFAULT `0` | Orden de visualización. |
| `extra_metadata` | `JSONB` | DEFAULT `'{}'` | Metadatos extensibles. |

---

### 2.6 `languages` (Idiomas)

| Columna | Tipo | Restricciones | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK | Identificador único. |
| `name` | `JSONB` | NOT NULL | Ej. `{"es": "Español"}`, `{"es": "Inglés"}`. |
| `level` | `JSONB` | NOT NULL | Ej. `{"es": "Nativo"}`, `{"es": "Nivel B2"}`. |
| `certification` | `VARCHAR(120)` | NULL | Ej. `Linguaskill`. |
| `display_order` | `INTEGER` | DEFAULT `0` | Orden de visualización. |

---

### 2.7 `interests` (Intereses Personales — Puente a Futuras Colecciones)

| Columna | Tipo | Restricciones | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK | Identificador único. |
| `title` | `JSONB` | NOT NULL | Ej. `{"es": "Videojuegos"}`, `{"es": "Anime & Manga"}`, `{"es": "Música & Instrumentos"}`. |
| `description` | `JSONB` | NOT NULL | Breve descripción personal. |
| `icon_key` | `VARCHAR(60)` | NULL | Nombre de ícono Lucide (ej. `gamepad-2`, `book-open`, `music`). |
| `image_url` | `TEXT` | NULL | Imagen opcional en MinIO. |
| `link_url` | `TEXT` | NULL | Ruta interna futura (ej. `/collections/games`) o externa. |
| `display_order` | `INTEGER` | DEFAULT `0` | Orden de visualización. |
| `extra_metadata` | `JSONB` | DEFAULT `'{}'` | Metadatos extensibles. |

---

## 3. Tablas del Módulo Portfolio

### 3.1 `projects` (Proyectos Técnicos)

| Columna | Tipo | Restricciones | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK | Identificador único. |
| `slug` | `VARCHAR(120)` | UNIQUE, NOT NULL | Identificador estable para seed idempotente y anclas HTML. |
| `title` | `JSONB` | NOT NULL | Título bilingüe (`{"es": "..."}`). |
| `subtitle` | `JSONB` | NOT NULL | Subtítulo editorial breve (`{"es": "..."}`). |
| `description` | `JSONB` | NOT NULL | Descripción técnica concisa del proyecto (`{"es": "..."}`). |
| `highlights` | `JSONB` | DEFAULT `'[]'` | Lista ordenada de logros técnicos bilingües: `[{"es": "..."}]`. |
| `github_url` | `TEXT` | NULL | Enlace al repositorio u organización en GitHub. |
| `media_items` | `JSONB` | DEFAULT `'[]'` | Arreglo escalable de recursos multimedia ordenados (`id`, `type`: `"youtube"` o `"image"`, `url`, `caption`, `order`, `metadata`). |
| `is_featured` | `BOOLEAN` | DEFAULT `false` | Marca visual de proyecto destacado. |
| `display_order` | `INTEGER` | DEFAULT `0` | Orden manual de visualización en `/portfolio`. |
| `extra_metadata` | `JSONB` | DEFAULT `'{}'` | Metadatos extensibles sin migración inmediata. |
| `created_at` / `updated_at` | `TIMESTAMPTZ` | NOT NULL | Auditoría. |

### 3.2 `project_skills` (Relación Muchos-a-Muchos con `skills`)
* `project_id` (`UUID`, FK -> `projects.id` ON DELETE CASCADE)
* `skill_id` (`UUID`, FK -> `skills.id` ON DELETE CASCADE)
* PK compuesta (`project_id`, `skill_id`) + `created_at` / `updated_at`.

Las etiquetas propias de proyectos que no pertenecen al catálogo general del CV (como `PyTorch`, `YOLO`, `Vision Transformers`, `WebSockets`, `PySide6`, `NumPy`, `PortAudio`, `PyInstaller`) se registran en `skills` con `extra_metadata = {"project_tag_only": true}` para que aparezcan en los proyectos y en el filtro del Portfolio sin alterar el listado curado del CV.

---

## 4. Scripts de Carga Inicial (Idempotentes)

### 4.1 `backend/app/seeds/seed_cv.py`

El script de *seed* del CV es **100% idempotente** (si ya existe el perfil, actualiza/verifica sin duplicar registros) y carga automáticamente:
* **Perfil:** Andrés Joshua Rodríguez Guerrero, titular enfocado en Datos, Backend e IA (con base sólida en Frontend), correo `arguerrero06@gmail.com`, celular `+51 947 827 323`, `Lima, Perú`, LinkedIn y GitHub.
* **Educación:** UPC — Egresado de Ciencias de la Computación (2021 – 2026).
* **Experiencias (2):**
  1. Fractal — Trainee de Desarrollo de Software (Mar. 2026 – Jun. 2026), con sus 4 logros y tags (`React`, `C#`, `.NET`, `SQL Server`, `Git`, `Bash`, `SOLID`).
  2. Corte Superior de Justicia de Ayacucho — Practicante Preprofesional de Sistemas e IA (Ago. 2025 – Nov. 2025), con sus 4 logros y tags (`Angular 19`, `n8n`, `PostgreSQL`, `pgvector`, `Google Gemini`, `IA`).
* **Certificaciones (8):** Todos los cursos del CV actual con sus fechas y notas destacadas (`Primer Puesto - Nota: 20/20` en SQL y `Nota: 19/20` en Power BI).
* **Habilidades e Idiomas:** Todas las habilidades técnicas clasificadas en sus 4 categorías, habilidades blandas e idiomas (Español Nativo, Inglés Nivel B2 - Linguaskill).
* **Intereses iniciales (3):** Videojuegos, Anime y Manga, Música e Instrumentos.

### 4.2 `backend/app/seeds/seed_portfolio.py`

El script de *seed* del Portfolio es **100% idempotente** (clave natural `slug` en `projects` y `name` en `skills`) y carga:
* **Etiquetas de proyecto (`project_tag_only`):** `PyTorch`, `YOLO`, `Vision Transformers`, `WebSockets`, `PySide6`, `NumPy`, `PortAudio`, `PyInstaller`.
* **Proyectos iniciales (2):**
  1. **UrbanSentinel** (`slug: "urbansentinel"`): Videovigilancia inteligente en tiempo real con YOLO11 + Vision Transformers DINOv3 + Temporal Smoother, FastAPI, WebSockets, React, PostgreSQL y Docker (`https://github.com/urban-sentinel`).
  2. **Clong** (`slug: "clong"`): Metrónomo de escritorio para Windows programable y de alta precisión para piano con PySide6, NumPy, sounddevice/PortAudio y PyInstaller (`https://github.com/Joshua-RG/Clong`).
