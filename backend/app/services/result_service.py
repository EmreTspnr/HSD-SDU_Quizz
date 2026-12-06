from datetime import datetime, timezone
from uuid import uuid4

from app.core.db import db
from app.schemas.result import GameResultOut, LeaderboardEntryIn
from app.services import quiz_service


def _new_result_id() -> str:
    return f"game_{uuid4().hex[:8]}"


def _to_result_out(doc: dict) -> GameResultOut:
    return GameResultOut.model_validate({**doc, "id": doc["_id"]})


async def save_game_result(pin: str, quiz_id: str, leaderboard: list[dict]) -> GameResultOut:
    """Oyun bitince çağrılır. leaderboard: [{"id", "nickname", "score", "streak"}, ...]"""
    entries = [LeaderboardEntryIn.model_validate(item) for item in leaderboard]
    entries.sort(key=lambda entry: entry.score, reverse=True)  # en yüksek skor başta

    quiz = await quiz_service.get_quiz(quiz_id)

    players = [
        {
            "rank": rank,
            "player_id": entry.id,
            "nickname": entry.nickname,
            "score": entry.score,
            "streak": entry.streak,
        }
        for rank, entry in enumerate(entries, start=1)
    ]
    doc = {
        "_id": _new_result_id(),
        "pin": pin,
        "quiz_id": quiz_id,
        "quiz_title": quiz.title if quiz else "(silinmiş quiz)",
        "question_count": len(quiz.questions) if quiz else 0,
        "played_at": datetime.now(timezone.utc),
        "player_count": len(players),
        "leaderboard": players,
    }
    await db.game_results.insert_one(doc)
    return _to_result_out(doc)


async def list_results_for_quiz(quiz_id: str) -> list[GameResultOut]:
    cursor = db.game_results.find({"quiz_id": quiz_id}).sort("played_at", -1)
    docs = await cursor.to_list()
    return [_to_result_out(doc) for doc in docs]


async def get_result(result_id: str) -> GameResultOut | None:
    doc = await db.game_results.find_one({"_id": result_id})
    if doc is None:
        return None
    return _to_result_out(doc)