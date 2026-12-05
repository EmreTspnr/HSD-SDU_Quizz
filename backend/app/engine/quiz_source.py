"""
Oyun motorunun quiz'i aldığı tek nokta.
Şimdilik quiz_service.get_quiz'i (model döndürüyor) camelCase sözlüğe çeviriyor.
Arkadaşın get_quiz_for_game'i push edince bu dosya tek satıra iner.
"""
from app.services.quiz_service import get_quiz as get_quiz_model


async def get_quiz(quiz_id: str) -> dict | None:
    quiz = await get_quiz_model(quiz_id)
    if quiz is None:
        return None
    return quiz.model_dump(by_alias=True)