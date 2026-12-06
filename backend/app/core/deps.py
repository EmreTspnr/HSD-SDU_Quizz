import secrets

from fastapi import Header, HTTPException, status

from app.core.config import settings


async def require_admin(x_admin_key: str | None = Header(default=None)) -> None:
    """Fail-closed admin authentication: ADMIN_KEY must be configured and matched."""
    configured_key = settings.admin_key.strip()
    if not configured_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Admin key is not configured on the server",
        )
    if (
        x_admin_key is None
        or not x_admin_key.strip()
        or not secrets.compare_digest(
            x_admin_key.encode("utf-8"), configured_key.encode("utf-8")
        )
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing admin key",
        )