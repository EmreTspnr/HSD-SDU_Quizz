"""
[BE 2] Oyun motoru: oda state yönetimi, PIN üretimi, soru akışı, puanlama,
yeniden bağlanma (oyuncu + host) ve oda temizliği.
Sözleşme: docs/contract.md -> Bölüm 4 & 5
"""
import asyncio
import random
import secrets
import time
from dataclasses import dataclass, field
from enum import Enum

from app.engine.scoring import calculate_points

GRACE_MS = 300  # cevap için ağ gecikmesi toleransı
DISCONNECT_GRACE_SEC = 8  # kopan oyuncuyu "herkes cevapladı mı" hesabında bu kadar bekle
LOBBY_GRACE_SEC = 20  # lobide kopan oyuncu bu sürede dönmezse silinir
HOST_GRACE_SEC = 120  # host bu sürede dönmezse oda kapanır
END_TTL_SEC = 600  # biten oda bu kadar süre sonra silinir
INACTIVE_TTL_SEC = 7200  # bu kadar süre hareketsiz oda silinir
CLEANUP_INTERVAL_SEC = 15  # temizlik taraması aralığı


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
    id: str  # kalıcı oyuncu kimliği (socket id DEĞİL)
    nickname: str
    sid: str  # şu anki socket bağlantısı, yeniden bağlanınca değişir
    token: str  # gizli yeniden bağlanma anahtarı, kimseye gösterilmez
    score: int = 0
    streak: int = 0
    correct_time_ms: int = 0  # eşitlikte hızlı olan öne geçsin diye
    connected: bool = True
    disconnected_at: float | None = None  # time.monotonic()
    last_result: dict | None = None  # son player:question_result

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
    host_token: str = ""  # gizli host yeniden bağlanma anahtarı
    host_connected: bool = True
    host_disconnected_at: float | None = None
    phase: Phase = Phase.LOBBY
    players: dict[str, Player] = field(default_factory=dict)  # player_id -> Player
    current_question: int = -1
    question_started_at: float = 0.0  # time.monotonic()
    question_started_ms: int = 0  # epoch ms (istemciye gönderilen)
    answers: dict[str, Answer] = field(default_factory=dict)  # player_id -> Answer
    timer_task: asyncio.Task | None = None
    last_ended: dict | None = None  # son game:question_ended
    last_finished: dict | None = None  # game:finished
    last_activity: float = field(default_factory=time.monotonic)
    ended_at: float | None = None  # oyun bittiği an

    @property
    def question(self) -> dict:
        return self.quiz["questions"][self.current_question]


class GameManager:
    def __init__(self) -> None:
        self.rooms: dict[str, RoomState] = {}
        self.sid_index: dict[str, tuple[str, str]] = {}  # sid -> (pin, player_id)

    # ---------- Oda ve oyuncu ----------

    def _generate_pin(self) -> str:
        while True:
            pin = str(random.randint(100000, 999999))
            if pin not in self.rooms:
                return pin

    def touch(self, room: RoomState) -> None:
        room.last_activity = time.monotonic()

    def create_room(self, host_sid: str, quiz: dict) -> RoomState:
        room = RoomState(
            pin=self._generate_pin(),
            host_sid=host_sid,
            quiz=quiz,
            host_token=secrets.token_urlsafe(16),
        )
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

        player = Player(
            id=f"player_{secrets.token_hex(4)}",
            nickname=nickname,
            sid=sid,
            token=secrets.token_urlsafe(16),
        )
        room.players[player.id] = player
        self.sid_index[sid] = (room.pin, player.id)
        self.touch(room)
        return player

    def remove_player(self, room: RoomState, player: Player) -> None:
        room.players.pop(player.id, None)
        room.answers.pop(player.id, None)
        self.sid_index.pop(player.sid, None)

    def find_by_sid(self, sid: str) -> tuple[RoomState, Player] | None:
        entry = self.sid_index.get(sid)
        if entry is None:
            return None
        room = self.rooms.get(entry[0])
        if room is None:
            return None
        player = room.players.get(entry[1])
        if player is None or player.sid != sid:
            return None
        return room, player

    def mark_disconnected(self, sid: str) -> tuple[RoomState, Player] | None:
        """
        Bağlantısı kopan oyuncuyu 'bağlı değil' yapar (silmez).
        Host, bilinmeyen ya da yerine yenisi gelmiş eski bağlantı ise None döner.
        """
        entry = self.sid_index.pop(sid, None)
        if entry is None:
            return None
        room = self.rooms.get(entry[0])
        player = room.players.get(entry[1]) if room else None
        if room is None or player is None or player.sid != sid:
            return None
        player.connected = False
        player.disconnected_at = time.monotonic()
        return room, player

    def rejoin_player(
        self, pin: str, token: str, new_sid: str
    ) -> tuple[RoomState, Player, str]:
        """Token'a göre oyuncuyu yeni bağlantıya bağlar. (oda, oyuncu, eski sid) döner."""
        room = self.get_room(pin)
        token_bytes = str(token or "").encode()
        player = next(
            (
                p
                for p in room.players.values()
                if secrets.compare_digest(p.token.encode(), token_bytes)
            ),
            None,
        )
        if player is None:
            raise GameError("INVALID_TOKEN", "Oturum bulunamadı, odaya yeniden katıl.")

        old_sid = player.sid
        self.sid_index.pop(old_sid, None)
        player.sid = new_sid
        player.connected = True
        player.disconnected_at = None
        self.sid_index[new_sid] = (room.pin, player.id)
        self.touch(room)
        return room, player, old_sid

    def players_payload(self, room: RoomState) -> dict:
        return {
            "pin": room.pin,
            "players": [p.to_dict() for p in room.players.values()],
        }

    # ---------- Host bağlantısı ----------

    def find_rooms_by_host(self, sid: str) -> list[RoomState]:
        """Bu bağlantının host olduğu TÜM odalar (aynı host art arda oda açabilir)."""
        return [r for r in self.rooms.values() if r.host_sid == sid]

    def mark_host_disconnected(self, room: RoomState) -> None:
        room.host_connected = False
        room.host_disconnected_at = time.monotonic()

    def rejoin_host(self, pin: str, token: str, new_sid: str) -> tuple[RoomState, str]:
        """Host'u yeni bağlantıya bağlar. (oda, eski sid) döner."""
        room = self.get_room(pin)
        if not secrets.compare_digest(
            room.host_token.encode(), str(token or "").encode()
        ):
            raise GameError("INVALID_TOKEN", "Oturum bulunamadı, odaya yeniden katıl.")

        old_sid = room.host_sid
        room.host_sid = new_sid
        room.host_connected = True
        room.host_disconnected_at = None
        self.touch(room)
        return room, old_sid

    # ---------- Oda temizliği ----------

    def expired_rooms(self) -> list[tuple[RoomState, str]]:
        """Kapatılması gereken odalar ve sebebi (HOST_LEFT, FINISHED, INACTIVE)."""
        now = time.monotonic()
        expired: list[tuple[RoomState, str]] = []
        for room in self.rooms.values():
            if (
                not room.host_connected
                and room.phase != Phase.GAME_OVER
                and room.host_disconnected_at is not None
                and now - room.host_disconnected_at > HOST_GRACE_SEC
            ):
                expired.append((room, "HOST_LEFT"))
            elif (
                room.phase == Phase.GAME_OVER
                and room.ended_at is not None
                and now - room.ended_at > END_TTL_SEC
            ):
                expired.append((room, "FINISHED"))
            elif now - room.last_activity > INACTIVE_TTL_SEC:
                expired.append((room, "INACTIVE"))
        return expired

    def close_room(self, room: RoomState) -> None:
        if room.timer_task is not None:
            room.timer_task.cancel()
        for player in room.players.values():
            self.sid_index.pop(player.sid, None)
        self.rooms.pop(room.pin, None)

    # ---------- Soru akışı ----------

    def _question_payload(self, room: RoomState) -> dict:
        q = room.question
        return {
            "questionIndex": room.current_question,
            "totalQuestions": len(room.quiz["questions"]),
            "text": q["text"],
            "options": q["options"],
            "durationSec": q["durationSec"],
            "startedAt": room.question_started_ms,
        }

    def _remaining_ms(self, room: RoomState) -> int:
        limit_ms = room.question["durationSec"] * 1000
        elapsed_ms = int((time.monotonic() - room.question_started_at) * 1000)
        return max(0, limit_ms - elapsed_ms)

    def begin_question(self, room: RoomState) -> dict:
        """Sıradaki soruyu başlatır. Dönen payload'da correctOptionId YOK."""
        room.current_question += 1
        room.phase = Phase.QUESTION_ACTIVE
        room.answers = {}
        room.question_started_at = time.monotonic()
        room.question_started_ms = int(time.time() * 1000)
        self.touch(room)
        return self._question_payload(room)

    def _required_ids(self, room: RoomState) -> set[str]:
        """Cevabı beklenen oyuncular: bağlı olanlar + az önce kopmuş olanlar."""
        now = time.monotonic()
        return {
            p.id
            for p in room.players.values()
            if p.connected
            or (
                p.disconnected_at is not None
                and now - p.disconnected_at < DISCONNECT_GRACE_SEC
            )
        }

    def answer_progress(self, room: RoomState) -> tuple[int, int]:
        """(cevaplayan sayısı, beklenen toplam) döner."""
        answered = set(room.answers)
        return len(answered), len(self._required_ids(room) | answered)

    def everyone_answered(self, room: RoomState) -> bool:
        required = self._required_ids(room)
        return bool(required) and required <= set(room.answers)

    def submit_answer(
        self, room: RoomState, sid: str, question_index: int, option_id: str
    ) -> tuple[int, int]:
        """Cevabı kaydeder. (cevaplayan sayısı, beklenen toplam) döner."""
        found = self.find_by_sid(sid)
        if found is None or found[0] is not room:
            raise GameError("INVALID_ANSWER", "Bu odada oyuncu değilsin.")
        player = found[1]

        if room.phase != Phase.QUESTION_ACTIVE or question_index != room.current_question:
            raise GameError("INVALID_ANSWER", "Süre doldu veya soru değişti.")
        if player.id in room.answers:
            raise GameError("INVALID_ANSWER", "Bu soruyu zaten yanıtladın.")

        q = room.question
        if option_id not in {o["id"] for o in q["options"]}:
            raise GameError("INVALID_ANSWER", "Geçersiz şık.")

        # Süreyi SUNUCU ölçer, istemcinin saatine güvenmeyiz.
        elapsed_ms = int((time.monotonic() - room.question_started_at) * 1000)
        limit_ms = q["durationSec"] * 1000
        if elapsed_ms > limit_ms + GRACE_MS:
            raise GameError("INVALID_ANSWER", "Süre doldu.")

        room.answers[player.id] = Answer(
            option_id=option_id, response_ms=min(elapsed_ms, limit_ms)
        )
        self.touch(room)
        return self.answer_progress(room)

    def finish_question(
        self, room: RoomState
    ) -> tuple[dict, dict[str, dict]] | None:
        """
        Soruyu bitirir, puanları hesaplar.
        Dönen: (game:question_ended payload'ı, {player_id: player:question_result payload'ı})
        Soru zaten bitmişse None döner (zamanlayıcı ile erken bitirme çakışabilir).
        """
        if room.phase != Phase.QUESTION_ACTIVE:
            return None
        room.phase = Phase.QUESTION_RESULT

        q = room.question
        limit_ms = q["durationSec"] * 1000
        counts = {o["id"]: 0 for o in q["options"]}
        outcome: dict[str, tuple[bool, int]] = {}  # player_id -> (doğru mu, puan)

        for player_id, player in room.players.items():
            answer = room.answers.get(player_id)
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
            outcome[player_id] = (is_correct, points)

        board = self.leaderboard(room)
        ranks = {entry["id"]: i + 1 for i, entry in enumerate(board)}

        ended = {
            "questionIndex": room.current_question,
            "correctOptionId": q["correctOptionId"],
            "optionCounts": counts,
            "leaderboard": board,
        }
        per_player = {
            player_id: {
                "isCorrect": is_correct,
                "earnedPoints": points,
                "totalScore": room.players[player_id].score,
                "rank": ranks[player_id],
                "streak": room.players[player_id].streak,
            }
            for player_id, (is_correct, points) in outcome.items()
        }

        # Yeniden bağlanan oyuncuya / host'a gösterebilmek için sakla
        room.last_ended = ended
        for player_id, payload in per_player.items():
            room.players[player_id].last_result = payload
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
        room.ended_at = time.monotonic()
        self.touch(room)
        board = self.leaderboard(room)
        room.last_finished = {"podium": board[:3], "leaderboard": board}
        return room.last_finished

    # ---------- Yeniden bağlanan oyuncuya / host'a durum özeti ----------

    def player_state(self, room: RoomState, player: Player) -> dict:
        rank = None
        if room.phase != Phase.LOBBY:
            board = self.leaderboard(room)
            rank = next(
                (i + 1 for i, e in enumerate(board) if e["id"] == player.id), None
            )

        state = {
            "pin": room.pin,
            "playerId": player.id,
            "nickname": player.nickname,
            "quizTitle": room.quiz["title"],
            "phase": room.phase.value,
            "score": player.score,
            "streak": player.streak,
            "rank": rank,
            "hostConnected": room.host_connected,
            "serverTime": int(time.time() * 1000),
        }

        if room.phase == Phase.LOBBY:
            state["players"] = [p.to_dict() for p in room.players.values()]
        elif room.phase == Phase.QUESTION_ACTIVE:
            state["question"] = {
                **self._question_payload(room),
                "remainingMs": self._remaining_ms(room),
            }
            answer = room.answers.get(player.id)
            state["hasAnswered"] = answer is not None
            state["answeredOptionId"] = answer.option_id if answer else None
        elif room.phase == Phase.QUESTION_RESULT:
            state["question"] = self._question_payload(room)
            answer = room.answers.get(player.id)
            state["hasAnswered"] = answer is not None
            state["answeredOptionId"] = answer.option_id if answer else None
            state["questionEnded"] = room.last_ended
            state["myResult"] = player.last_result
        elif room.phase == Phase.GAME_OVER:
            state["finished"] = room.last_finished
        return state

    def host_state(self, room: RoomState) -> dict:
        state = {
            "pin": room.pin,
            "quizId": room.quiz["id"],
            "quizTitle": room.quiz["title"],
            "totalQuestions": len(room.quiz["questions"]),
            "phase": room.phase.value,
            "players": [p.to_dict() for p in room.players.values()],
            "serverTime": int(time.time() * 1000),
        }

        if room.phase == Phase.QUESTION_ACTIVE:
            state["question"] = {
                **self._question_payload(room),
                "remainingMs": self._remaining_ms(room),
            }
            answered, total = self.answer_progress(room)
            state["answeredCount"] = answered
            state["totalPlayers"] = total
        elif room.phase == Phase.QUESTION_RESULT:
            state["question"] = self._question_payload(room)
            state["questionEnded"] = room.last_ended
        elif room.phase == Phase.GAME_OVER:
            state["finished"] = room.last_finished
        return state


game_manager = GameManager()