import socketio

from app.engine.game_manager import game_manager


def register_socket_events(sio: socketio.AsyncServer) -> None:
    """
    [BE 2] Tüm Socket.IO event handler'larını burada tanımlayın.
    Event isimleri ve payloadlar için: docs/contract.md -> Bölüm 5
    """

    @sio.event
    async def connect(sid: str, environ: dict) -> None:
        print(f"[socket] connected: {sid}")

    @sio.event
    async def disconnect(sid: str) -> None:
        print(f"[socket] disconnected: {sid}")
        # TODO [BE 2]: Oyuncu/Host odadan ayrılınca state'i temizleyin

    @sio.on("host:create_room")
    async def on_host_create_room(sid: str, data: dict) -> None:
        # TODO [BE 2]: game_manager ile oda oluşturup 'room:created' yayınlayın
        _ = (sid, data, game_manager)

    @sio.on("player:join_room")
    async def on_player_join_room(sid: str, data: dict) -> None:
        # TODO [BE 2]: PIN kontrolü, sio.enter_room(sid, pin), 'player:joined' & 'room:players_updated'
        _ = (sid, data)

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
