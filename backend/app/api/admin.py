from fastapi import APIRouter, Depends

from app.core.deps import require_admin

router = APIRouter(
    prefix="/admin",
    tags=["admin"],
    dependencies=[Depends(require_admin)],
)


@router.post("/verify")
async def verify_admin():
    return {"authenticated": True}
