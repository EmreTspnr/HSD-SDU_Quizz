import { useState } from 'react';
import { usePlayerStore } from '../store/usePlayerStore';
import { JoinForm } from '../components/JoinForm';
import { WaitingScreen } from '../components/WaitingScreen';
import { DevTestRoom } from '../components/DevTestRoom';

/** Logo dosyası gelene kadar yer tutucu */
function HsdWordmark() {
  return (
    <p className="flex items-center gap-2 text-base font-bold text-slate-200">
      <span className="rounded-md bg-hsd px-1.5 py-0.5 text-sm font-black tracking-tight text-white">
        HSD
      </span>
      Quizz
    </p>
  );
}

/**
 * [FE 2] Oyuncu ekranı: PIN + takma ad → bekleme (LOBBY).
 * Socket dinleyicileri burada değil, services/playerSocket.ts içinde tek sefer kurulur.
 * Soru / sonuç ekranları sonraki adımda phase'e göre eklenecek.
 */
export function PlayerGamePage() {
  const phase = usePlayerStore((state) => state.phase);
  // PIN taslağı sayfada tutulur ki dev aracı formu doldurabilsin
  const [pinDraft, setPinDraft] = useState('');

  const inLobby = phase === 'LOBBY';

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col px-5 pt-6 pb-10 caret-hsd-bright selection:bg-hsd/60 selection:text-white">
      <header>
        <HsdWordmark />
      </header>

      <div className="pt-12">
        {inLobby ? (
          <WaitingScreen />
        ) : (
          <JoinForm pin={pinDraft} onPinChange={setPinDraft} />
        )}
      </div>

      {import.meta.env.DEV && !inLobby && (
        <div className="mt-auto pt-12">
          <DevTestRoom onUsePin={setPinDraft} />
        </div>
      )}
    </main>
  );
}
