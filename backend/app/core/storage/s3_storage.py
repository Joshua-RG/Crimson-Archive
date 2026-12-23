"""S3-compatible object storage adapter for MinIO, Cloudflare R2, or AWS S3."""

import asyncio
from functools import lru_cache
from typing import Any

import boto3
from botocore.config import Config

from app.core.config import Settings, get_settings


class S3StorageProvider:
    def __init__(self, settings: Settings) -> None:
        self._bucket = settings.minio_bucket
        self._public_url = (settings.minio_public_url or settings.minio_endpoint).rstrip("/")
        self._client: Any = boto3.client(
            "s3",
            endpoint_url=settings.minio_endpoint,
            aws_access_key_id=settings.minio_root_user,
            aws_secret_access_key=settings.minio_root_password,
            region_name=settings.minio_region,
            config=Config(signature_version="s3v4"),
        )

    async def upload(self, *, data: bytes, key: str, content_type: str) -> str:
        await asyncio.to_thread(
            self._client.put_object,
            Bucket=self._bucket,
            Key=key,
            Body=data,
            ContentType=content_type,
        )
        return self.get_public_url(key=key)

    async def delete(self, *, key: str) -> None:
        await asyncio.to_thread(
            self._client.delete_object,
            Bucket=self._bucket,
            Key=key,
        )

    def get_public_url(self, *, key: str) -> str:
        clean_key = key.lstrip("/")
        return f"{self._public_url}/{self._bucket}/{clean_key}"


@lru_cache(maxsize=1)
def get_storage_provider() -> S3StorageProvider:
    return S3StorageProvider(get_settings())
