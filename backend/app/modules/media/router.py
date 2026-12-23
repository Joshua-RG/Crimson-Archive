"""HTTP router for protected media upload and deletion endpoints."""

from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, UploadFile, status

from app.core.security import AdminSessionDep
from app.core.storage.interface import StorageServiceProtocol
from app.core.storage.s3_storage import get_storage_provider
from app.modules.media.schemas import MediaDeleteRequest, MediaFolder, MediaUploadResponse
from app.modules.media.service import MediaService

router = APIRouter(prefix="/media", tags=["media"])


def get_media_service(
    storage: Annotated[StorageServiceProtocol, Depends(get_storage_provider)],
) -> MediaService:
    return MediaService(storage=storage)


MediaServiceDep = Annotated[MediaService, Depends(get_media_service)]


@router.post("/upload", response_model=MediaUploadResponse, status_code=status.HTTP_201_CREATED)
async def upload_media(
    _admin: AdminSessionDep,
    service: MediaServiceDep,
    file: Annotated[UploadFile, File(...)],
    folder: Annotated[MediaFolder, Form(...)],
) -> MediaUploadResponse:
    data = await file.read()
    return await service.upload(filename=file.filename, data=data, folder=folder)


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
async def delete_media(
    payload: MediaDeleteRequest,
    _admin: AdminSessionDep,
    service: MediaServiceDep,
) -> None:
    await service.delete(key=payload.key)
