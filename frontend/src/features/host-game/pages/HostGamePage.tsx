/**
 * [FE 1] Host Oyun Ekranı (Lobi -> Soru Projeksiyonu -> Sonuç -> Podyum)
 * TODO [FE 1]:
 * 1. `gameSocket.emit(SOCKET_EVENTS.HOST_CREATE_ROOM, { quizId })` ile oda açın.
 * 2. `room:players_updated`, `game:question_started`, `game:question_ended`, `game:finished` eventlerini dinleyin.
 * 3. `useHostStore` fazlarına göre Lobi / Soru / Liderlik / Podyum bileşenlerini gösterin.
 */
export function HostGamePage() {
  return (
    <main className="mx-auto max-w-4xl p-8">
      <h1 className="text-2xl font-bold">Host Ekranı</h1>
      <p className="mt-2 text-slate-400">
        [FE 1] Host lobi, soru projeksiyonu ve podyum bileşenleri buraya eklenecek.
      </p>
    </main>
  );
}
