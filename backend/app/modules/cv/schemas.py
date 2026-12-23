"""Pydantic v2 request and response schemas for the CV module."""

import uuid
from datetime import date
from typing import Any

from pydantic import Field

from app.modules.cv.models import SkillCategory
from app.shared.types import BaseSchema, LocalizedText, LocalizedTextRead, SupportedLang


class SocialLinkRead(BaseSchema):
    platform: str = Field(min_length=1, max_length=60)
    label: str = Field(min_length=1, max_length=150)
    url: str = Field(min_length=1, max_length=500)


class SkillRead(BaseSchema):
    id: uuid.UUID
    name: str
    category: SkillCategory
    display_order: int
    extra_metadata: dict[str, Any]


class SkillCreate(BaseSchema):
    name: str = Field(min_length=1, max_length=100)
    category: SkillCategory
    display_order: int = 0
    extra_metadata: dict[str, Any] = Field(default_factory=dict)


class SkillPatch(BaseSchema):
    name: str | None = Field(default=None, min_length=1, max_length=100)
    category: SkillCategory | None = None
    display_order: int | None = None
    extra_metadata: dict[str, Any] | None = None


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


class ProfilePatch(BaseSchema):
    full_name: str | None = Field(default=None, min_length=1, max_length=150)
    headline: LocalizedText | None = None
    bio_professional: LocalizedText | None = None
    bio_personal: LocalizedText | None = None
    avatar_url: str | None = None
    cv_pdf_url: str | None = None
    is_available: bool | None = None
    availability_label: LocalizedText | None = None
    email: str | None = Field(default=None, min_length=3, max_length=150)
    phone: str | None = Field(default=None, max_length=40)
    location: str | None = Field(default=None, min_length=1, max_length=120)
    social_links: list[SocialLinkRead] | None = None
    extra_metadata: dict[str, Any] | None = None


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


class ExperienceCreate(BaseSchema):
    company: str = Field(min_length=1, max_length=150)
    company_logo_url: str | None = None
    role: LocalizedText
    start_date: date
    end_date: date | None = None
    is_current: bool = False
    location: str | None = Field(default=None, max_length=120)
    achievements: list[LocalizedText] = Field(default_factory=list)
    skill_ids: list[uuid.UUID] = Field(default_factory=list)
    display_order: int = 0
    extra_metadata: dict[str, Any] = Field(default_factory=dict)


class ExperiencePatch(BaseSchema):
    company: str | None = Field(default=None, min_length=1, max_length=150)
    company_logo_url: str | None = None
    role: LocalizedText | None = None
    start_date: date | None = None
    end_date: date | None = None
    is_current: bool | None = None
    location: str | None = Field(default=None, max_length=120)
    achievements: list[LocalizedText] | None = None
    skill_ids: list[uuid.UUID] | None = None
    display_order: int | None = None
    extra_metadata: dict[str, Any] | None = None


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


class EducationCreate(BaseSchema):
    institution: str = Field(min_length=1, max_length=180)
    institution_logo_url: str | None = None
    degree: LocalizedText
    start_date: date
    end_date: date | None = None
    location: str | None = Field(default=None, max_length=120)
    description: LocalizedText | None = None
    display_order: int = 0
    extra_metadata: dict[str, Any] = Field(default_factory=dict)


class EducationPatch(BaseSchema):
    institution: str | None = Field(default=None, min_length=1, max_length=180)
    institution_logo_url: str | None = None
    degree: LocalizedText | None = None
    start_date: date | None = None
    end_date: date | None = None
    location: str | None = Field(default=None, max_length=120)
    description: LocalizedText | None = None
    display_order: int | None = None
    extra_metadata: dict[str, Any] | None = None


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


class CertificationCreate(BaseSchema):
    name: LocalizedText
    issuer: str = Field(min_length=1, max_length=150)
    issuer_logo_url: str | None = None
    issue_date: date
    distinction: LocalizedText | None = None
    credential_url: str | None = None
    certificate_image_url: str | None = None
    display_order: int = 0
    extra_metadata: dict[str, Any] = Field(default_factory=dict)


class CertificationPatch(BaseSchema):
    name: LocalizedText | None = None
    issuer: str | None = Field(default=None, min_length=1, max_length=150)
    issuer_logo_url: str | None = None
    issue_date: date | None = None
    distinction: LocalizedText | None = None
    credential_url: str | None = None
    certificate_image_url: str | None = None
    display_order: int | None = None
    extra_metadata: dict[str, Any] | None = None


class LanguageRead(BaseSchema):
    id: uuid.UUID
    name: LocalizedTextRead
    level: LocalizedTextRead
    certification: str | None
    display_order: int


class LanguageCreate(BaseSchema):
    name: LocalizedText
    level: LocalizedText
    certification: str | None = Field(default=None, max_length=120)
    display_order: int = 0


class LanguagePatch(BaseSchema):
    name: LocalizedText | None = None
    level: LocalizedText | None = None
    certification: str | None = Field(default=None, max_length=120)
    display_order: int | None = None


class InterestRead(BaseSchema):
    id: uuid.UUID
    title: LocalizedTextRead
    description: LocalizedTextRead
    icon_key: str | None
    image_url: str | None
    link_url: str | None
    display_order: int
    extra_metadata: dict[str, Any]


class InterestCreate(BaseSchema):
    title: LocalizedText
    description: LocalizedText
    icon_key: str | None = Field(default=None, max_length=60)
    image_url: str | None = None
    link_url: str | None = None
    display_order: int = 0
    extra_metadata: dict[str, Any] = Field(default_factory=dict)


class InterestPatch(BaseSchema):
    title: LocalizedText | None = None
    description: LocalizedText | None = None
    icon_key: str | None = Field(default=None, max_length=60)
    image_url: str | None = None
    link_url: str | None = None
    display_order: int | None = None
    extra_metadata: dict[str, Any] | None = None


class CVAggregateRead(BaseSchema):
    lang: SupportedLang
    profile: ProfileRead
    experiences: list[ExperienceRead]
    educations: list[EducationRead]
    certifications: list[CertificationRead]
    skills: GroupedSkillsRead
    languages: list[LanguageRead]
    interests: list[InterestRead]
