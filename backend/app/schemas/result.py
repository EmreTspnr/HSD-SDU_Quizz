from datetime import datetime

from pydantic import Field

from app.schemas.base import CamelModel


class LeaderboardEntryIn(CamelModel):
    """Real-time tarafından gelen skor tablosu satırı."""

    id: str | None = None
    nickname: str = Field(min_length=1, max_length=50)
    score: int = 0
    streak: int = 0


class PlayerResultOut(CamelModel):
    rank: int
    player_id: str | None = None
    nickname: str
    score: int
    streak: int


class GameResultOut(CamelModel):
    id: str
    pin: str
    quiz_id: str
    quiz_title: str
    question_count: int
    played_at: datetime
    player_count: int
    leaderboard: list[PlayerResultOut]