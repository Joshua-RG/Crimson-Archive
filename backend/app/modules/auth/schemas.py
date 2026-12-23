"""Pydantic schemas for the admin edit-lock authentication module."""

from pydantic import BaseModel, Field


class UnlockRequest(BaseModel):
    passphrase: str = Field(min_length=1, max_length=256)


class AuthStatusResponse(BaseModel):
    is_admin: bool
