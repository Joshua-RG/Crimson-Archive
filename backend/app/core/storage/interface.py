"""Abstract storage protocol following Dependency Inversion Principle (SOLID)."""

from typing import Protocol


class StorageServiceProtocol(Protocol):
    async def upload(self, *, data: bytes, key: str, content_type: str) -> str: ...

    async def delete(self, *, key: str) -> None: ...

    def get_public_url(self, *, key: str) -> str: ...


StorageProvider = StorageServiceProtocol
