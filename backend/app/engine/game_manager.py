"""
[BE 2] Oyun motoru iskeleti (oda state yönetimi, PIN üretimi, geri sayım ve puanlama).
Sözleşme: docs/contract.md -> Bölüm 4 & 5
"""


class GameManager:
    def __init__(self) -> None:
        # TODO [BE 2]: Aktif odaları (pin -> RoomState) burada tutun
        self.rooms: dict = {}


game_manager = GameManager()
