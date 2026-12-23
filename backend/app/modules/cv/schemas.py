"""Pydantic v2 response schemas for the public CV read API."""

import uuid
from datetime import date
from typing import Any

from app.modules.cv.models import SkillCategory
from app.shared.types import BaseSchema, LocalizedTextRead, SupportedLang


class SocialLinkRead(BaseSchema):
    platform: str
    label: str
    url: str


class SkillRead(BaseSchema):
    id: uuid.UUID
    name: str
    category: SkillCategory
    display_order: int
    extra_metadata: dict[str, Any]


class GroupedSkillsRead(BaseSchema):
    language: list[SkillRead]
    framework: list[SkillRead]
    database: list[SkillRead]
    tool_cloud: list[SkillRead]
    soft_skill: list[SkillRead]


class ProfileRead(BaseSchema):
    id: uuid.UUID
    full_name: str
    headline: LocalizedTextRead
    bio_professional: LocalizedTextRead
    bio_personal: LocalizedTextRead | None
    avatar_url: str | None
    cv_pdf_url: str | None
    is_available: bool
    availability_label: LocalizedTextRead
    email: str
    phone: str | None
    location: str
    social_links: list[SocialLinkRead]
    extra_metadata: dict[str, Any]


class ExperienceRead(BaseSchema):
    id: uuid.UUID
    company: str
    company_logo_url: str | None
    role: LocalizedTextRead
    start_date: date
    end_date: date | None
    is_current: bool
    location: str | None
    achievements: list[LocalizedTextRead]
    skills: list[SkillRead]
    display_order: int
    extra_metadata: dict[str, Any]


class EducationRead(BaseSchema):
    id: uuid.UUID
    institution: str
    institution_logo_url: str | None
    degree: LocalizedTextRead
    start_date: date
    end_date: date | None
    location: str | None
    description: LocalizedTextRead | None
    display_order: int
    extra_metadata: dict[str, Any]


class CertificationRead(BaseSchema):
    id: uuid.UUID
    name: LocalizedTextRead
    issuer: str
    issuer_logo_url: str | None
    issue_date: date
    distinction: LocalizedTextRead | None
    credential_url: str | None
    certificate_image_url: str | None
    display_order: int
    extra_metadata: dict[str, Any]


class LanguageRead(BaseSchema):
    id: uuid.UUID
    name: LocalizedTextRead
    level: LocalizedTextRead
    certification: str | None
    display_order: int


class InterestRead(BaseSchema):
    id: uuid.UUID
    title: LocalizedTextRead
    description: LocalizedTextRead
    icon_key: str | None
    image_url: str | None
    link_url: str | None
    display_order: int
    extra_metadata: dict[str, Any]


class CVAggregateRead(BaseSchema):
    lang: SupportedLang
    profile: ProfileRead
    experiences: list[ExperienceRead]
    educations: list[EducationRead]
    certifications: list[CertificationRead]
    skills: GroupedSkillsRead
    languages: list[LanguageRead]
    interests: list[InterestRead]
