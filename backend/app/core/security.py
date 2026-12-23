"""Security primitives: Argon2id passphrase hashing, HttpOnly JWT sessions, and rate limiting."""

import time
from collections import defaultdict, deque
from datetime import UTC, datetime, timedelta
from threading import Lock
from typing import Annotated

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError, VerifyMismatchError
from fastapi import Depends, Request

from app.core.config import Settings, get_settings
from app.core.exceptions import UnauthorizedError

SESSION_COOKIE_NAME = "access_token"
ADMIN_SUBJECT = "admin"
ADMIN_TOKEN_TYPE = "admin_session"
UNLOCK_MAX_ATTEMPTS = 5
UNLOCK_WINDOW_SECONDS = 15 * 60

_password_hasher = PasswordHasher()


def hash_passphrase(passphrase: str) -> str:
    return _password_hasher.hash(passphrase)


def verify_passphrase(passphrase: str, passphrase_hash: str) -> bool:
    if not passphrase or not passphrase_hash:
        return False
    try:
        return _password_hasher.verify(passphrase_hash, passphrase)
    except (VerifyMismatchError, InvalidHashError, VerificationError):
        return False


def create_admin_token(settings: Settings) -> str:
    if not settings.jwt_secret_key:
        raise RuntimeError("JWT_SECRET_KEY is not configured")
    now = datetime.now(UTC)
    payload = {
        "sub": ADMIN_SUBJECT,
        "type": ADMIN_TOKEN_TYPE,
        "iat": now,
        "exp": now + timedelta(minutes=settings.jwt_expire_minutes),
    }
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)


def verify_admin_token(token: str, settings: Settings) -> bool:
    if not token or not settings.jwt_secret_key:
        return False
    try:
        payload = jwt.decode(
            token,
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm],
        )
    except jwt.PyJWTError:
        return False
    return payload.get("sub") == ADMIN_SUBJECT and payload.get("type") == ADMIN_TOKEN_TYPE


def get_client_ip(request: Request) -> str:
    forwarded_for = request.headers.get("x-forwarded-for")
    if forwarded_for:
        first_ip = forwarded_for.split(",")[0].strip()
        if first_ip:
            return first_ip
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


class SlidingWindowRateLimiter:
    def __init__(self, *, max_attempts: int, window_seconds: int) -> None:
        self._max_attempts = max_attempts
        self._window_seconds = window_seconds
        self._attempts: dict[str, deque[float]] = defaultdict(deque)
        self._lock = Lock()

    def allow_attempt(self, key: str) -> bool:
        now = time.monotonic()
        cutoff = now - self._window_seconds
        with self._lock:
            timestamps = self._attempts[key]
            while timestamps and timestamps[0] <= cutoff:
                timestamps.popleft()
            if len(timestamps) >= self._max_attempts:
                return False
            timestamps.append(now)
            return True

    def reset(self, key: str | None = None) -> None:
        with self._lock:
            if key is None:
                self._attempts.clear()
            else:
                self._attempts.pop(key, None)


_unlock_rate_limiter = SlidingWindowRateLimiter(
    max_attempts=UNLOCK_MAX_ATTEMPTS,
    window_seconds=UNLOCK_WINDOW_SECONDS,
)


def get_unlock_rate_limiter() -> SlidingWindowRateLimiter:
    return _unlock_rate_limiter


def is_admin_request(request: Request, settings: Settings | None = None) -> bool:
    resolved_settings = settings or get_settings()
    token = request.cookies.get(SESSION_COOKIE_NAME)
    if not token:
        return False
    return verify_admin_token(token, resolved_settings)


def require_admin_session(
    request: Request,
    settings: Annotated[Settings, Depends(get_settings)],
) -> None:
    if not is_admin_request(request, settings):
        raise UnauthorizedError("Sesión de administrador requerida.")


AdminSessionDep = Annotated[None, Depends(require_admin_session)]
