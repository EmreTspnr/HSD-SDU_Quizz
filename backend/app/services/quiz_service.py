from datetime import datetime, timezone
from uuid import uuid4

from app.core.db import db
from app.schemas.quiz import QuizIn, QuizOut, QuizSummary


def _new_quiz_id() -> str:
    return f"quiz_{uuid4().hex[:8]}"
def _now() -> datetime:
    """MongoDB tarihleri milisaniye hassasiyetinde saklar; aynı değeri baştan kullan."""
    now = datetime.now(timezone.utc)
    return now.replace(microsecond=now.microsecond // 1000 * 1000)

def _to_quiz_out(doc: dict) -> QuizOut:
    # MongoDB'deki "_id" alanını API'deki "id" alanına çeviriyoruz
    return QuizOut.model_validate({**doc, "id": doc["_id"]})


async def list_quizzes() -> list[QuizSummary]:
    cursor = db.quizzes.find({}).sort("created_at", -1)  # en yeni üstte
    docs = await cursor.to_list()
    return [
        QuizSummary(
            id=doc["_id"],
            title=doc["title"],
            description=doc["description"],
            question_count=len(doc["questions"]),
        )
        for doc in docs
    ]


async def get_quiz(quiz_id: str) -> QuizOut | None:
    """Quiz yoksa None döner. Real-time tarafı bunu QUIZ_NOT_FOUND için kullanır."""
    doc = await db.quizzes.find_one({"_id": quiz_id})
    if doc is None:
        return None
    return _to_quiz_out(doc)


async def create_quiz(data: QuizIn) -> QuizOut:
    now = _now()
    doc = data.model_dump()
    doc["_id"] = _new_quiz_id()
    doc["created_at"] = now
    doc["updated_at"] = now
    await db.quizzes.insert_one(doc)
    return _to_quiz_out(doc)


async def update_quiz(quiz_id: str, data: QuizIn) -> QuizOut | None:
    changes = data.model_dump()
    changes["updated_at"] = _now()
    result = await db.quizzes.update_one({"_id": quiz_id}, {"$set": changes})
    if result.matched_count == 0:
        return None
    return await get_quiz(quiz_id)


async def delete_quiz(quiz_id: str) -> bool:
    result = await db.quizzes.delete_one({"_id": quiz_id})
    return result.deleted_count == 1

async def get_quiz_for_game(quiz_id: str) -> dict | None:
    """Real-time tarafı için: mock_quiz.get_quiz ile aynı biçimde (camelCase sözlük) döner."""
    quiz = await get_quiz(quiz_id)
    if quiz is None:
        return None
    return quiz.model_dump(by_alias=True, mode="json")