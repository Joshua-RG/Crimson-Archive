"""Shared Pydantic base schemas and bilingual LocalizedText helpers."""

from typing import Literal

from pydantic import BaseModel, ConfigDict

LocalizedTextDict = dict[str, str]
SupportedLang = Literal["es", "en"]
DEFAULT_LANG: SupportedLang = "es"


class BaseSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class LocalizedText(BaseSchema):
    es: str
    en: str | None = None


class LocalizedTextRead(LocalizedText):
    value: str


def localized_text(es: str, en: str | None = None) -> LocalizedTextDict:
    data: LocalizedTextDict = {"es": es}
    if en is not None:
        data["en"] = en
    return data


def resolve_localized_text(
    data: LocalizedTextDict,
    lang: str = DEFAULT_LANG,
) -> LocalizedTextRead:
    es_value = data.get("es", "")
    en_value = data.get("en")

    requested = data.get(lang)
    if requested and requested.strip():
        resolved = requested
    elif es_value and es_value.strip():
        resolved = es_value
    else:
        resolved = next((val for val in data.values() if val and val.strip()), "")

    return LocalizedTextRead(es=es_value, en=en_value, value=resolved)


def resolve_optional_localized_text(
    data: LocalizedTextDict | None,
    lang: str = DEFAULT_LANG,
) -> LocalizedTextRead | None:
    if data is None:
        return None
    return resolve_localized_text(data, lang=lang)
