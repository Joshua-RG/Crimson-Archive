"""Shared Pydantic base schemas and bilingual LocalizedText helpers."""

from pydantic import BaseModel, ConfigDict

LocalizedTextDict = dict[str, str]


class BaseSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class LocalizedText(BaseSchema):
    es: str
    en: str | None = None


def localized_text(es: str, en: str | None = None) -> LocalizedTextDict:
    data: LocalizedTextDict = {"es": es}
    if en is not None:
        data["en"] = en
    return data
