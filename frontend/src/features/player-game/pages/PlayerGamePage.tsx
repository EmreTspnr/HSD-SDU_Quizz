/**
 * [FE 2] Oyuncu Ekranı (PIN + Nickname -> Bekleme -> 4 Şık -> Sonuç)
 * TODO [FE 2]:
 * 1. PIN & Nickname formu ile `SOCKET_EVENTS.PLAYER_JOIN_ROOM` gönderin.
 * 2. `player:joined`, `game:question_started`, `player:question_result`, `game:finished` eventlerini dinleyin.
 * 3. `OptionTile` bileşeniyle `PLAYER_SUBMIT_ANSWER` gönderin.
 */
export function PlayerGamePage() {
  return (
    <main className="mx-auto max-w-md p-6">
      <h1 className="text-2xl font-bold">Oyuncu Ekranı</h1>
      <p className="mt-2 text-slate-400">
        [FE 2] PIN girişi, 4 renkli şık ve anlık sonuç ekranları buraya eklenecek.
      </p>
    </main>
  );
}
