"""
[BE 2] Oyun motoru: oda state yönetimi, PIN üretimi, soru akışı ve puanlama.
Sözleşme: docs/contract.md -> Bölüm 4 & 5
"""
import asyncio
import random
import time
from dataclasses import dataclass, field
from enum import Enum

from app.engine.scoring import calculate_points

GRACE_MS = 300  # ağ gecikmesi toleransı: süre bitiminden sonra bu kadar daha cevap kabul edilir


class GameError(Exception):
    """Handler'ların 'room:error' olarak istemciye ileteceği hata."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


class Phase(str, Enum):
    LOBBY = "LOBBY"
    QUESTION_ACTIVE = "QUESTION_ACTIVE"
    QUESTION_RESULT = "QUESTION_RESULT"
    LEADERBOARD = "LEADERBOARD"
    GAME_OVER = "GAME_OVER"


@dataclass
class Player:
    id: str  # socket sid
    nickname: str
    score: int = 0
    streak: int = 0
    correct_time_ms: int = 0  # eşitlikte hızlı olan öne geçsin diye

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "nickname": self.nickname,
            "score": self.score,
            "streak": self.streak,
        }


@dataclass
class Answer:
    option_id: str
    response_ms: int


@dataclass
class RoomState:
    pin: str
    host_sid: str
    quiz: dict
    phase: Phase = Phase.LOBBY
    players: dict[str, Player] = field(default_factory=dict)  # sid -> Player
    current_question: int = -1
    question_started_at: float = 0.0  # time.monotonic()
    answers: dict[str, Answer] = field(default_factory=dict)  # sid -> Answer
    timer_task: asyncio.Task | None = None

    @property
    def question(self) -> dict:
        return self.quiz["questions"][self.current_question]


class GameManager:
    def __init__(self) -> None:
        self.rooms: dict[str, RoomState] = {}

    # ---------- Oda ve oyuncu ----------

    def _generate_pin(self) -> str:
        while True:
            pin = str(random.randint(100000, 999999))
            if pin not in self.rooms:
                return pin

    def create_room(self, host_sid: str, quiz: dict) -> RoomState:
        room = RoomState(pin=self._generate_pin(), host_sid=host_sid, quiz=quiz)
        self.rooms[room.pin] = room
        return room

    def get_room(self, pin: str) -> RoomState:
        room = self.rooms.get(str(pin).strip())
        if room is None:
            raise GameError("ROOM_NOT_FOUND", "Bu PIN ile aktif oda bulunamadı.")
        return room

    def get_host_room(self, pin: str, sid: str) -> RoomState:
        room = self.get_room(pin)
        if room.host_sid != sid:
            raise GameError(
                "UNAUTHORIZED_HOST", "Bu işlemi sadece oyunu açan host yapabilir."
            )
        return room

    def add_player(self, pin: str, sid: str, nickname: str) -> Player:
        room = self.get_room(pin)
        if room.phase != Phase.LOBBY:
            raise GameError("GAME_ALREADY_STARTED", "Oyun başladı, artık katılamazsın.")

        nickname = (nickname or "").strip()
        if not 2 <= len(nickname) <= 20:
            raise GameError("INVALID_NICKNAME", "Takma ad 2-20 karakter olmalı.")
        if any(p.nickname.lower() == nickname.lower() for p in room.players.values()):
            raise GameError("NICKNAME_TAKEN", "Bu takma ad bu odada kullanılıyor.")

        player = Player(id=sid, nickname=nickname)
        room.players[sid] = player
        return player

    def remove_player_from_lobby(self, sid: str) -> str | None:
        """Lobideki oyuncu ayrılırsa siler ve odanın PIN'ini döner."""
        for pin, room in self.rooms.items():
            if room.phase == Phase.LOBBY and sid in room.players:
                del room.players[sid]
                return pin
        return None

    def players_payload(self, room: RoomState) -> dict:
        return {
            "pin": room.pin,
            "players": [p.to_dict() for p in room.players.values()],
        }

    # ---------- Soru akışı ----------

    def begin_question(self, room: RoomState) -> dict:
        """Sıradaki soruyu başlatır. Dönen payload'da correctOptionId YOK."""
        room.current_question += 1
        room.phase = Phase.QUESTION_ACTIVE
        room.answers = {}
        room.question_started_at = time.monotonic()
        q = room.question
        return {
            "questionIndex": room.current_question,
            "totalQuestions": len(room.quiz["questions"]),
            "text": q["text"],
            "options": q["options"],
            "durationSec": q["durationSec"],
            "startedAt": int(time.time() * 1000),
        }

    def submit_answer(
        self, room: RoomState, sid: str, question_index: int, option_id: str
    ) -> tuple[int, int]:
        """Cevabı kaydeder. (cevaplayan sayısı, toplam oyuncu) döner."""
        if sid not in room.players:
            raise GameError("INVALID_ANSWER", "Bu odada oyuncu değilsin.")
        if room.phase != Phase.QUESTION_ACTIVE or question_index != room.current_question:
            raise GameError("INVALID_ANSWER", "Süre doldu veya soru değişti.")
        if sid in room.answers:
            raise GameError("INVALID_ANSWER", "Bu soruyu zaten yanıtladın.")

        q = room.question
        if option_id not in {o["id"] for o in q["options"]}:
            raise GameError("INVALID_ANSWER", "Geçersiz şık.")

        # Süreyi SUNUCU ölçer, istemcinin saatine güvenmeyiz.
        elapsed_ms = int((time.monotonic() - room.question_started_at) * 1000)
        limit_ms = q["durationSec"] * 1000
        if elapsed_ms > limit_ms + GRACE_MS:
            raise GameError("INVALID_ANSWER", "Süre doldu.")

        room.answers[sid] = Answer(option_id=option_id, response_ms=min(elapsed_ms, limit_ms))
        return len(room.answers), len(room.players)

    def finish_question(
        self, room: RoomState
    ) -> tuple[dict, dict[str, dict]] | None:
        """
        Soruyu bitirir, puanları hesaplar.
        Dönen: (game:question_ended payload'ı, {sid: player:question_result payload'ı})
        Soru zaten bitmişse None döner (zamanlayıcı ile erken bitirme çakışabilir).
        """
        if room.phase != Phase.QUESTION_ACTIVE:
            return None
        room.phase = Phase.QUESTION_RESULT

        q = room.question
        limit_ms = q["durationSec"] * 1000
        counts = {o["id"]: 0 for o in q["options"]}
        outcome: dict[str, tuple[bool, int]] = {}  # sid -> (doğru mu, kazanılan puan)

        for sid, player in room.players.items():
            answer = room.answers.get(sid)
            is_correct = answer is not None and answer.option_id == q["correctOptionId"]
            if answer is not None:
                counts[answer.option_id] += 1

            points = calculate_points(
                is_correct=is_correct,
                response_ms=answer.response_ms if answer else limit_ms,
                duration_ms=limit_ms,
                max_points=q["points"],
                streak=player.streak,
            )
            if is_correct:
                player.streak += 1
                player.correct_time_ms += answer.response_ms
            else:
                player.streak = 0
            player.score += points
            outcome[sid] = (is_correct, points)

        board = self.leaderboard(room)
        ranks = {entry["id"]: i + 1 for i, entry in enumerate(board)}

        ended = {
            "questionIndex": room.current_question,
            "correctOptionId": q["correctOptionId"],
            "optionCounts": counts,
            "leaderboard": board,
        }
        per_player = {
            sid: {
                "isCorrect": is_correct,
                "earnedPoints": points,
                "totalScore": room.players[sid].score,
                "rank": ranks[sid],
                "streak": room.players[sid].streak,
            }
            for sid, (is_correct, points) in outcome.items()
        }
        return ended, per_player

    def leaderboard(self, room: RoomState) -> list[dict]:
        ordered = sorted(
            room.players.values(), key=lambda p: (-p.score, p.correct_time_ms)
        )
        return [p.to_dict() for p in ordered]

    def has_next_question(self, room: RoomState) -> bool:
        return room.current_question + 1 < len(room.quiz["questions"])

    def finish_game(self, room: RoomState) -> dict:
        room.phase = Phase.GAME_OVER
        board = self.leaderboard(room)
        return {"podium": board[:3], "leaderboard": board}


game_manager = GameManager()