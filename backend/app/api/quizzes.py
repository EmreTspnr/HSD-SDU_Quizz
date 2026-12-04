from fastapi import APIRouter

router = APIRouter(prefix="/quizzes", tags=["quizzes"])


# TODO [BE 1]: docs/contract.md Bölüm 3'e göre CRUD endpointlerini yazın.
# GET    /api/v1/quizzes
# GET    /api/v1/quizzes/{quiz_id}
# POST   /api/v1/quizzes
# PUT    /api/v1/quizzes/{quiz_id}
# DELETE /api/v1/quizzes/{quiz_id}
@router.get("")
async def list_quizzes():
    return []
