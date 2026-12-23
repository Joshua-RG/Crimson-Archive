"""Business logic for owner edit-lock authentication."""

from app.core.config import Settings
from app.core.exceptions import RateLimitExceededError, UnauthorizedError
from app.core.security import (
    SlidingWindowRateLimiter,
    create_admin_token,
    verify_passphrase,
)


class AuthService:
    def __init__(
        self,
        settings: Settings,
        rate_limiter: SlidingWindowRateLimiter,
    ) -> None:
        self._settings = settings
        self._rate_limiter = rate_limiter

    def unlock(self, *, passphrase: str, client_ip: str) -> str:
        if not self._rate_limiter.allow_attempt(client_ip):
            raise RateLimitExceededError()

        if not verify_passphrase(passphrase, self._settings.admin_passphrase_hash):
            raise UnauthorizedError("Clave maestra incorrecta.")

        return create_admin_token(self._settings)
