"""Media validation and storage orchestration decoupled via StorageServiceProtocol."""

import uuid
from pathlib import Path

from app.core.exceptions import (
    BadRequestError,
    PayloadTooLargeError,
    UnsupportedMediaTypeError,
)
from app.core.storage.interface import StorageServiceProtocol
from app.modules.media.schemas import MediaFolder, MediaUploadResponse

MAX_IMAGE_BYTES = 5 * 1024 * 1024
MAX_PDF_BYTES = 10 * 1024 * 1024

ALLOWED_EXTENSION_MIME_MAP: dict[str, str] = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".svg": "image/svg+xml",
    ".pdf": "application/pdf",
}

ALLOWED_FOLDER_PREFIXES = {f"{folder.value}/" for folder in MediaFolder}


def _detect_real_mime(data: bytes) -> str | None:
    if data.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    if data.startswith(b"%PDF-"):
        return "application/pdf"

    # SVG is XML text; inspect prefix and reject embedded script tags.
    try:
        text_sample = data[:4096].decode("utf-8").lstrip("\ufeff \t\r\n").lower()
    except UnicodeDecodeError:
        return None
    if "<svg" in text_sample and "<script" not in text_sample:
        return "image/svg+xml"
    return None


class MediaService:
    def __init__(self, storage: StorageServiceProtocol) -> None:
        self._storage = storage

    async def upload(
        self,
        *,
        filename: str | None,
        data: bytes,
        folder: MediaFolder,
    ) -> MediaUploadResponse:
        if not filename:
            raise BadRequestError("El archivo debe incluir un nombre válido.")
        if not data:
            raise BadRequestError("El archivo está vacío.")

        extension = Path(filename).suffix.lower()
        expected_mime = ALLOWED_EXTENSION_MIME_MAP.get(extension)
        if expected_mime is None:
            raise UnsupportedMediaTypeError(
                "Extensión de archivo no permitida. Usa jpg, png, webp, svg o pdf."
            )

        detected_mime = _detect_real_mime(data)
        if detected_mime != expected_mime:
            raise UnsupportedMediaTypeError(
                "El contenido real del archivo no coincide con el tipo permitido."
            )

        max_size = MAX_PDF_BYTES if detected_mime == "application/pdf" else MAX_IMAGE_BYTES
        if len(data) > max_size:
            limit_mb = max_size // (1024 * 1024)
            raise PayloadTooLargeError(f"El archivo supera el tamaño máximo de {limit_mb} MB.")

        canonical_ext = ".jpg" if extension == ".jpeg" else extension
        key = f"{folder.value}/{uuid.uuid4().hex}{canonical_ext}"
        public_url = await self._storage.upload(
            data=data,
            key=key,
            content_type=detected_mime,
        )
        return MediaUploadResponse(
            url=public_url,
            key=key,
            content_type=detected_mime,
            size=len(data),
        )

    async def delete(self, *, key: str) -> None:
        clean_key = key.strip()
        if ".." in clean_key or clean_key.startswith("/"):
            raise BadRequestError("La clave de archivo no es válida.")
        if not any(clean_key.startswith(prefix) for prefix in ALLOWED_FOLDER_PREFIXES):
            raise BadRequestError("La clave de archivo no pertenece a una carpeta permitida.")
        await self._storage.delete(key=clean_key)
