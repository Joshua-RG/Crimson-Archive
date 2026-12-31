"""Pydantic v2 request and response schemas for the Portfolio module."""

import re
import uuid
from typing import Any
from urllib.parse import parse_qs, urlparse

from pydantic import Field, model_validator

from app.modules.cv.schemas import SkillRead
from app.modules.portfolio.models import MediaItemType
from app.shared.types import BaseSchema, LocalizedText, LocalizedTextRead, SupportedLang

YOUTUBE_ID_PATTERN = re.compile(r"^[A-Za-z0-9_-]{11}$")
YOUTUBE_ALLOWED_HOSTS = {
    "youtube.com",
    "www.youtube.com",
    "m.youtube.com",
    "youtu.be",
    "www.youtu.be",
    "youtube-nocookie.com",
    "www.youtube-nocookie.com",
}


def extract_youtube_video_id(raw_url: str) -> str | None:
    parsed = urlparse(raw_url.strip())
    if parsed.scheme not in {"http", "https"}:
        return None
    host = parsed.netloc.lower()
    if host not in YOUTUBE_ALLOWED_HOSTS:
        return None

    candidate: str | None = None
    path_parts = [part for part in parsed.path.split("/") if part]
    if host in {"youtu.be", "www.youtu.be"}:
        candidate = path_parts[0] if path_parts else None
    elif parsed.path == "/watch":
        candidate = parse_qs(parsed.query).get("v", [None])[0]
    elif len(path_parts) >= 2 and path_parts[0] in {"embed", "shorts", "live"}:
        candidate = path_parts[1]

    if candidate and YOUTUBE_ID_PATTERN.match(candidate):
        return candidate
    return None


def build_youtube_embed_url(raw_url: str) -> str | None:
    video_id = extract_youtube_video_id(raw_url)
    if video_id is None:
        return None
    return f"https://www.youtube-nocookie.com/embed/{video_id}"


class MediaItemInput(BaseSchema):
    id: str | None = Field(default=None, max_length=64)
    type: MediaItemType
    url: str = Field(min_length=1, max_length=1000)
    caption: LocalizedText | None = None
    order: int = 0
    metadata: dict[str, Any] = Field(default_factory=dict)

    @model_validator(mode="after")
    def validate_media_url(self) -> "MediaItemInput":
        clean_url = self.url.strip()
        if self.type == MediaItemType.YOUTUBE:
            if extract_youtube_video_id(clean_url) is None:
                raise ValueError("La URL de YouTube no es válida.")
        elif self.type == MediaItemType.IMAGE:
            if not (
                clean_url.startswith("http://")
                or clean_url.startswith("https://")
                or clean_url.startswith("/")
            ):
                raise ValueError("La URL de la imagen debe ser http(s) o una ruta relativa.")
        self.url = clean_url
        return self


class MediaItemRead(BaseSchema):
    id: str
    type: MediaItemType
    url: str
    embed_url: str | None = None
    caption: LocalizedTextRead | None = None
    order: int
    metadata: dict[str, Any]


class ProjectRead(BaseSchema):
    id: uuid.UUID
    slug: str
    title: LocalizedTextRead
    subtitle: LocalizedTextRead
    description: LocalizedTextRead
    highlights: list[LocalizedTextRead]
    github_url: str | None
    media_items: list[MediaItemRead]
    skills: list[SkillRead]
    is_featured: bool
    display_order: int
    extra_metadata: dict[str, Any]


class PortfolioAggregateRead(BaseSchema):
    lang: SupportedLang
    projects: list[ProjectRead]
    available_skills: list[SkillRead]


class ProjectCreate(BaseSchema):
    slug: str | None = Field(default=None, min_length=1, max_length=120)
    title: LocalizedText
    subtitle: LocalizedText
    description: LocalizedText
    highlights: list[LocalizedText] = Field(default_factory=list)
    github_url: str | None = Field(default=None, max_length=500)
    media_items: list[MediaItemInput] = Field(default_factory=list)
    skill_ids: list[uuid.UUID] = Field(default_factory=list)
    is_featured: bool = False
    display_order: int = 0
    extra_metadata: dict[str, Any] = Field(default_factory=dict)


class ProjectPatch(BaseSchema):
    slug: str | None = Field(default=None, min_length=1, max_length=120)
    title: LocalizedText | None = None
    subtitle: LocalizedText | None = None
    description: LocalizedText | None = None
    highlights: list[LocalizedText] | None = None
    github_url: str | None = Field(default=None, max_length=500)
    media_items: list[MediaItemInput] | None = None
    skill_ids: list[uuid.UUID] | None = None
    is_featured: bool | None = None
    display_order: int | None = None
    extra_metadata: dict[str, Any] | None = None
