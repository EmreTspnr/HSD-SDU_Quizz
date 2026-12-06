import secrets

from fastapi import Header, HTTPException, status

from app.core.config import settings


async def require_admin(x_admin_key: str | None = Header(default=None)) -> None:
    """ADMIN_KEY tanımlı değilse koruma kapalıdır."""
    if not settings.admin_key:
        return
    if x_admin_key is None or not secrets.compare_digest(
        x_admin_key.encode(), settings.admin_key.encode()
    ):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid or missing admin key")