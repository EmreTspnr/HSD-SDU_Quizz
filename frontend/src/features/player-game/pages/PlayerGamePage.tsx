import { useState } from 'react';
import hsdLogoWhite from '@/assets/logos/hsd-logo-white.png';
import { usePlayerStore } from '../store/usePlayerStore';
import { JoinForm } from '../components/JoinForm';
import { WaitingScreen } from '../components/WaitingScreen';
import { QuestionScreen } from '../components/QuestionScreen';
import { ResultScreen } from '../components/ResultScreen';
import { FinalScreen } from '../components/FinalScreen';
import { DevTestRoom } from '../components/DevTestRoom';

/** Resmi HSD logosu ve Quizz başlık kilidi */
function HsdWordmark() {
  return (
    <p className="flex items-center gap-3 text-base font-bold text-slate-200">
      <img
        src={hsdLogoWhite}
        alt="HSD - Huawei Student Developers"
        width={1024}
        height={296}
        className="h-7 w-auto shrink-0"
      />
      <span className="h-5 w-px bg-slate-700" aria-hidden="true" />
      <span className="tracking-tight text-slate-100">Quizz</span>
    </p>
  );
}

/**
 * [FE 2] Oyuncu ekranı: giriş → lobi → soru → sonuç → final.
 * Hangi ekranın görüneceğine yalnızca store'daki `phase` karar verir.
 * Socket dinleyicileri burada değil, services/playerSocket.ts içinde tek sefer kurulur.
 */
export function PlayerGamePage() {
  const phase = usePlayerStore((state) => state.phase);
  const nickname = usePlayerStore((state) => state.nickname);
  const questionIndex = usePlayerStore((state) => state.currentQuestion?.questionIndex);
  const hasDevRoom = usePlayerStore((state) => state.devTestRoom.pin !== null);
  // PIN taslağı sayfada tutulur ki dev aracı formu doldurabilsin
  const [pinDraft, setPinDraft] = useState('');

  const isJoined = phase !== 'IDLE';
  const showDevTools = import.meta.env.DEV && (!isJoined || hasDevRoom);
  // Bu sekme test odasının host'u ve oyuncu değilse kontroller formun üstünde dursun
  const devToolsFirst = showDevTools && hasDevRoom && !isJoined;
  const devTools = showDevTools && (
    <DevTestRoom onUsePin={setPinDraft} canUsePin={phase === 'IDLE'} />
  );

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col px-5 pt-6 pb-10 caret-hsd-bright selection:bg-hsd/60 selection:text-white">
      <header className="flex items-center justify-between gap-4">
        <HsdWordmark />
        {isJoined && phase !== 'LOBBY' && (
          <p className="min-w-0 truncate text-sm font-semibold text-slate-300">{nickname}</p>
        )}
      </header>

      {devToolsFirst && <div className="pt-8">{devTools}</div>}

      <div className={phase === 'IDLE' || phase === 'LOBBY' ? 'pt-12' : 'pt-8'}>
        {phase === 'IDLE' && <JoinForm pin={pinDraft} onPinChange={setPinDraft} />}
        {phase === 'LOBBY' && <WaitingScreen />}
        {phase === 'QUESTION_ACTIVE' && <QuestionScreen key={questionIndex} />}
        {(phase === 'QUESTION_RESULT' || phase === 'LEADERBOARD') && <ResultScreen />}
        {phase === 'GAME_OVER' && <FinalScreen />}
      </div>

      {showDevTools && !devToolsFirst && <div className="mt-auto pt-12">{devTools}</div>}
    </main>
  );
}
