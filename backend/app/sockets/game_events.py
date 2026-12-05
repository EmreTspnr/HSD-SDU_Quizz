import asyncio

import socketio

from app.engine.game_manager import (
    GRACE_MS,
    GameError,
    Phase,
    RoomState,
    game_manager,
)
from app.engine.quiz_source import get_quiz


def register_socket_events(sio: socketio.AsyncServer) -> None:
    """
    [BE 2] Tüm Socket.IO event handler'larını burada tanımlayın.
    Event isimleri ve payloadlar için: docs/contract.md -> Bölüm 5
    """

    async def emit_error(sid: str, err: GameError) -> None:
        await sio.emit(
            "room:error", {"code": err.code, "message": err.message}, to=sid
        )

    # ---------- Soru akışı yardımcıları ----------

    async def end_question(room: RoomState) -> None:
        result = game_manager.finish_question(room)
        if result is None:
            return  # soru zaten bitmiş
        ended, per_player = result

        # Erken bitirdiysek zamanlayıcıyı iptal et (kendi kendini iptal etme)
        task = room.timer_task
        if task is not None and task is not asyncio.current_task():
            task.cancel()

        await sio.emit("game:question_ended", ended, to=room.pin)
        for player_sid, payload in per_player.items():
            await sio.emit("player:question_result", payload, to=player_sid)

    async def question_timer(
        room: RoomState, question_index: int, duration_sec: int
    ) -> None:
        # Süre + ağ gecikmesi toleransı kadar bekle, sonra soruyu sunucu bitirir
        await asyncio.sleep(duration_sec + GRACE_MS / 1000)
        if room.current_question == question_index:
            await end_question(room)

    async def start_question(room: RoomState) -> None:
        payload = game_manager.begin_question(room)
        await sio.emit("game:question_started", payload, to=room.pin)
        room.timer_task = asyncio.create_task(
            question_timer(room, payload["questionIndex"], payload["durationSec"])
        )

    # ---------- Bağlantı ----------

    @sio.event
    async def connect(sid: str, environ: dict) -> None:
        print(f"[socket] connected: {sid}")

    @sio.event
    async def disconnect(sid: str) -> None:
        print(f"[socket] disconnected: {sid}")
        pin = game_manager.remove_player_from_lobby(sid)
        if pin:
            room = game_manager.get_room(pin)
            await sio.emit(
                "room:players_updated", game_manager.players_payload(room), to=pin
            )
        # TODO [BE 2]: Host ayrılırsa / oyun sırasında kopma (reconnect) mantığı

    # ---------- Lobi ----------

    @sio.on("host:create_room")
    async def on_host_create_room(sid: str, data: dict) -> None:
        data = data or {}
        try:
            quiz = await get_quiz(data.get("quizId", ""))
        except Exception as exc:  # veritabanına ulaşılamadı vb.
            print(f"[db] quiz okunamadı: {exc}")
            await emit_error(
                sid, GameError("SERVER_ERROR", "Sunucuda beklenmeyen bir hata oluştu.")
            )
            return
        if quiz is None:
            await emit_error(sid, GameError("QUIZ_NOT_FOUND", "Quiz bulunamadı."))
            return

        room = game_manager.create_room(sid, quiz)
        await sio.enter_room(sid, room.pin)
        await sio.emit(
            "room:created",
            {
                "pin": room.pin,
                "quizId": quiz["id"],
                "quizTitle": quiz["title"],
                "totalQuestions": len(quiz["questions"]),
            },
            to=sid,
        )

    @sio.on("player:join_room")
    async def on_player_join_room(sid: str, data: dict) -> None:
        data = data or {}
        try:
            player = game_manager.add_player(
                data.get("pin", ""), sid, data.get("nickname", "")
            )
            room = game_manager.get_room(data.get("pin", ""))
        except GameError as err:
            await emit_error(sid, err)
            return

        await sio.enter_room(sid, room.pin)
        await sio.emit(
            "player:joined",
            {
                "pin": room.pin,
                "playerId": player.id,
                "nickname": player.nickname,
                "quizTitle": room.quiz["title"],
            },
            to=sid,
        )
        await sio.emit(
            "room:players_updated", game_manager.players_payload(room), to=room.pin
        )

    # ---------- Oyun ----------

    @sio.on("host:start_game")
    async def on_host_start_game(sid: str, data: dict) -> None:
        data = data or {}
        try:
            room = game_manager.get_host_room(data.get("pin", ""), sid)
            if room.phase != Phase.LOBBY:
                raise GameError("GAME_ALREADY_STARTED", "Oyun zaten başladı.")
        except GameError as err:
            await emit_error(sid, err)
            return
        await start_question(room)

    @sio.on("player:submit_answer")
    async def on_player_submit_answer(sid: str, data: dict) -> None:
        data = data or {}
        try:
            room = game_manager.get_room(data.get("pin", ""))
            answered, total = game_manager.submit_answer(
                room, sid, data.get("questionIndex"), data.get("optionId")
            )
        except GameError as err:
            await emit_error(sid, err)
            return

        await sio.emit(
            "player:answer_ack",
            {"questionIndex": data["questionIndex"], "optionId": data["optionId"]},
            to=sid,
        )
        await sio.emit(
            "game:answer_received",
            {"answeredCount": answered, "totalPlayers": total},
            to=room.host_sid,
        )
        if answered >= total:  # herkes cevapladıysa beklemeden bitir
            await end_question(room)

    @sio.on("host:end_question")
    async def on_host_end_question(sid: str, data: dict) -> None:
        data = data or {}
        try:
            room = game_manager.get_host_room(data.get("pin", ""), sid)
        except GameError as err:
            await emit_error(sid, err)
            return
        await end_question(room)

    @sio.on("host:next_question")
    async def on_host_next_question(sid: str, data: dict) -> None:
        data = data or {}
        try:
            room = game_manager.get_host_room(data.get("pin", ""), sid)
        except GameError as err:
            await emit_error(sid, err)
            return

        if room.phase != Phase.QUESTION_RESULT:
            return  # soru sonucu gösterilmeden sonraki soruya geçilmez

        if game_manager.has_next_question(room):
            await start_question(room)
        else:
            await sio.emit("game:finished", game_manager.finish_game(room), to=room.pin)