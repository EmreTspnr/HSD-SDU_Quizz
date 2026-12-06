from fastapi import APIRouter, Depends, HTTPException, Response, status

from app.core.deps import require_admin
from app.schemas.quiz import QuizIn, QuizOut, QuizSummary
from app.services import quiz_service

router = APIRouter(
    prefix="/quizzes",
    tags=["quizzes"],
    dependencies=[Depends(require_admin)],
)


@router.get("", response_model=list[QuizSummary])
async def list_quizzes():
    return await quiz_service.list_quizzes()


@router.get("/{quiz_id}", response_model=QuizOut)
async def get_quiz(quiz_id: str):
    quiz = await quiz_service.get_quiz(quiz_id)
    if quiz is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Quiz not found")
    return quiz


@router.post("", response_model=QuizOut, status_code=status.HTTP_201_CREATED)
async def create_quiz(data: QuizIn):
    return await quiz_service.create_quiz(data)


@router.put("/{quiz_id}", response_model=QuizOut)
async def update_quiz(quiz_id: str, data: QuizIn):
    quiz = await quiz_service.update_quiz(quiz_id, data)
    if quiz is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Quiz not found")
    return quiz


@router.delete("/{quiz_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_quiz(quiz_id: str):
    deleted = await quiz_service.delete_quiz(quiz_id)
    if not deleted:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Quiz not found")
    return Response(status_code=status.HTTP_204_NO_CONTENT)