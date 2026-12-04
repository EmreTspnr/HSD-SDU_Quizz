import socketio

from app.engine.game_manager import GameError, game_manager
from app.engine.mock_quiz import get_quiz


def register_socket_events(sio: socketio.AsyncServer) -> None:
    """
    [BE 2] Tüm Socket.IO event handler'larını burada tanımlayın.
    Event isimleri ve payloadlar için: docs/contract.md -> Bölüm 5
    """

    async def emit_error(sid: str, err: GameError) -> None:
        await sio.emit(
            "room:error", {"code": err.code, "message": err.message}, to=sid
        )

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

    @sio.on("host:create_room")
    async def on_host_create_room(sid: str, data: dict) -> None:
        data = data or {}
        quiz = get_quiz(data.get("quizId", ""))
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
        except GameError as err:
            await emit_error(sid, err)
            return

        room = game_manager.get_room(data["pin"])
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

    @sio.on("host:start_game")
    async def on_host_start_game(sid: str, data: dict) -> None:
        # TODO [BE 2]: İlk soruyu 'game:question_started' ile odaya yayınlayın (correctOptionId OLMADAN)
        _ = (sid, data)

    @sio.on("player:submit_answer")
    async def on_player_submit_answer(sid: str, data: dict) -> None:
        # TODO [BE 2]: Cevabı kaydedin, 'player:answer_ack' ve Host'a 'game:answer_received' dönün
        _ = (sid, data)

    @sio.on("host:next_question")
    async def on_host_next_question(sid: str, data: dict) -> None:
        # TODO [BE 2]: Sonraki soruya geçin veya bittiyse 'game:finished' yayınlayın
        _ = (sid, data)