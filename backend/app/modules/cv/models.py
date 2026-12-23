"""SQLAlchemy 2.0 ORM models for the CV module."""

import uuid
from datetime import date
from enum import StrEnum
from typing import Any

from sqlalchemy import Boolean, Date, ForeignKey, Integer, String, Text, text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.shared.mixins import TimestampMixin, UUIDPrimaryKeyMixin
from app.shared.types import LocalizedTextDict


class SkillCategory(StrEnum):
    LANGUAGE = "language"
    FRAMEWORK = "framework"
    DATABASE = "database"
    TOOL_CLOUD = "tool_cloud"
    SOFT_SKILL = "soft_skill"


class Profile(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "profile"

    full_name: Mapped[str] = mapped_column(String(150), nullable=False)
    headline: Mapped[LocalizedTextDict] = mapped_column(JSONB, nullable=False)
    bio_professional: Mapped[LocalizedTextDict] = mapped_column(JSONB, nullable=False)
    bio_personal: Mapped[LocalizedTextDict | None] = mapped_column(JSONB, nullable=True)
    avatar_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    cv_pdf_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_available: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        server_default=text("true"),
        nullable=False,
    )
    availability_label: Mapped[LocalizedTextDict] = mapped_column(JSONB, nullable=False)
    email: Mapped[str] = mapped_column(String(150), nullable=False)
    phone: Mapped[str | None] = mapped_column(String(40), nullable=True)
    location: Mapped[str] = mapped_column(String(120), nullable=False)
    social_links: Mapped[list[dict[str, Any]]] = mapped_column(
        JSONB,
        default=list,
        server_default=text("'[]'::jsonb"),
        nullable=False,
    )
    extra_metadata: Mapped[dict[str, Any]] = mapped_column(
        JSONB,
        default=dict,
        server_default=text("'{}'::jsonb"),
        nullable=False,
    )


class ExperienceSkill(TimestampMixin, Base):
    __tablename__ = "experience_skills"

    experience_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("experiences.id", ondelete="CASCADE"),
        primary_key=True,
    )
    skill_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("skills.id", ondelete="CASCADE"),
        primary_key=True,
    )


class Experience(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "experiences"

    company: Mapped[str] = mapped_column(String(150), nullable=False)
    company_logo_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    role: Mapped[LocalizedTextDict] = mapped_column(JSONB, nullable=False)
    start_date: Mapped[date] = mapped_column(Date, nullable=False)
    end_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    is_current: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        server_default=text("false"),
        nullable=False,
    )
    location: Mapped[str | None] = mapped_column(String(120), nullable=True)
    achievements: Mapped[list[LocalizedTextDict]] = mapped_column(
        JSONB,
        default=list,
        server_default=text("'[]'::jsonb"),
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

    skills: Mapped[list["Skill"]] = relationship(
        secondary="experience_skills",
        back_populates="experiences",
    )


class Skill(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "skills"

    name: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    category: Mapped[str] = mapped_column(String(40), nullable=False)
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

    experiences: Mapped[list[Experience]] = relationship(
        secondary="experience_skills",
        back_populates="skills",
    )


class Education(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "educations"

    institution: Mapped[str] = mapped_column(String(180), nullable=False)
    institution_logo_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    degree: Mapped[LocalizedTextDict] = mapped_column(JSONB, nullable=False)
    start_date: Mapped[date] = mapped_column(Date, nullable=False)
    end_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    location: Mapped[str | None] = mapped_column(String(120), nullable=True)
    description: Mapped[LocalizedTextDict | None] = mapped_column(JSONB, nullable=True)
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


class Certification(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "certifications"

    name: Mapped[LocalizedTextDict] = mapped_column(JSONB, nullable=False)
    issuer: Mapped[str] = mapped_column(String(150), nullable=False)
    issuer_logo_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    issue_date: Mapped[date] = mapped_column(Date, nullable=False)
    distinction: Mapped[LocalizedTextDict | None] = mapped_column(JSONB, nullable=True)
    credential_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    certificate_image_url: Mapped[str | None] = mapped_column(Text, nullable=True)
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


class Language(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "languages"

    name: Mapped[LocalizedTextDict] = mapped_column(JSONB, nullable=False)
    level: Mapped[LocalizedTextDict] = mapped_column(JSONB, nullable=False)
    certification: Mapped[str | None] = mapped_column(String(120), nullable=True)
    display_order: Mapped[int] = mapped_column(
        Integer,
        default=0,
        server_default=text("0"),
        nullable=False,
    )


class Interest(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "interests"

    title: Mapped[LocalizedTextDict] = mapped_column(JSONB, nullable=False)
    description: Mapped[LocalizedTextDict] = mapped_column(JSONB, nullable=False)
    icon_key: Mapped[str | None] = mapped_column(String(60), nullable=True)
    image_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    link_url: Mapped[str | None] = mapped_column(Text, nullable=True)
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
