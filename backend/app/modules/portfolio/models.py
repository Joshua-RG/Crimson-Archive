"""SQLAlchemy 2.0 ORM models for the Portfolio module."""

import uuid
from enum import StrEnum
from typing import Any

from sqlalchemy import Boolean, ForeignKey, Integer, String, Text, text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.modules.cv.models import Skill
from app.shared.mixins import TimestampMixin, UUIDPrimaryKeyMixin
from app.shared.types import LocalizedTextDict


class MediaItemType(StrEnum):
    YOUTUBE = "youtube"
    IMAGE = "image"


class ProjectSkill(TimestampMixin, Base):
    __tablename__ = "project_skills"

    project_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("projects.id", ondelete="CASCADE"),
        primary_key=True,
    )
    skill_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("skills.id", ondelete="CASCADE"),
        primary_key=True,
    )


class Project(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "projects"

    slug: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)
    title: Mapped[LocalizedTextDict] = mapped_column(JSONB, nullable=False)
    subtitle: Mapped[LocalizedTextDict] = mapped_column(JSONB, nullable=False)
    description: Mapped[LocalizedTextDict] = mapped_column(JSONB, nullable=False)
    highlights: Mapped[list[LocalizedTextDict]] = mapped_column(
        JSONB,
        default=list,
        server_default=text("'[]'::jsonb"),
        nullable=False,
    )
    github_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    media_items: Mapped[list[dict[str, Any]]] = mapped_column(
        JSONB,
        default=list,
        server_default=text("'[]'::jsonb"),
        nullable=False,
    )
    is_featured: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        server_default=text("false"),
        nullable=False,
    )
    display_order: Mapped[int] = mapped_column(
        Integer,
        default=0,
        server_default=text("0"),
        nullable=False,
    )
    extra_metadata: Mapped[dict[str, Any]] = mapped_column(
        JSONB,
        default=dict,
        server_default=text("'{}'::jsonb"),
        nullable=False,
    )

    skills: Mapped[list[Skill]] = relationship(
        secondary="project_skills",
    )
