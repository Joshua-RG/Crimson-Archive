"""Pydantic schemas for media upload and deletion endpoints."""

from enum import StrEnum

from pydantic import BaseModel, Field


class MediaFolder(StrEnum):
    AVATARS = "avatars"
    LOGOS = "logos"
    CERTIFICATES = "certificates"
    CV = "cv"
    PROJECTS = "projects"


class MediaUploadResponse(BaseModel):
    url: str
    key: str
    content_type: str
    size: int


class MediaDeleteRequest(BaseModel):
    key: str = Field(min_length=1, max_length=512)
