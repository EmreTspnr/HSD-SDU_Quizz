"""
[BE 2] Oyun motoru: oda state yönetimi, PIN üretimi.
Sözleşme: docs/contract.md -> Bölüm 4 & 5
"""
import random
from dataclasses import dataclass, field
from enum import Enum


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

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "nickname": self.nickname,
            "score": self.score,
            "streak": self.streak,
        }


@dataclass
class RoomState:
    pin: str
    host_sid: str
    quiz: dict
    phase: Phase = Phase.LOBBY
    players: dict[str, Player] = field(default_factory=dict)  # sid -> Player
    current_question: int = -1


class GameManager:
    def __init__(self) -> None:
        self.rooms: dict[str, RoomState] = {}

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


game_manager = GameManager()