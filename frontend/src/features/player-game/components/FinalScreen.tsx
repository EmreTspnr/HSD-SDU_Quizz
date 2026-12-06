import { useEffect, useRef } from 'react';
import { Trophy } from 'lucide-react';
import { PodiumConfetti } from '@/shared/ui';
import { usePlayerStore } from '../store/usePlayerStore';
import { leaveGame } from '../services/playerSocket';

/** game:finished: oyuncunun final sırası, puanı ve podyum */
export function FinalScreen() {
  const finalResult = usePlayerStore((state) => state.finalResult);
  const playerId = usePlayerStore((state) => state.playerId);
  const nickname = usePlayerStore((state) => state.nickname);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  if (!finalResult) return null;

  const { podium, leaderboard } = finalResult;
  const myIndex = leaderboard.findIndex((player) => player.id === playerId);
  const me = myIndex >= 0 ? leaderboard[myIndex] : null;
  const rank = myIndex + 1;
  const onPodium = podium.some((player) => player.id === playerId);

  return (
    <section aria-labelledby="final-heading">
      {onPodium && <PodiumConfetti />}
      <h1
        id="final-heading"
        ref={headingRef}
        tabIndex={-1}
        className="text-[2.5rem] font-black leading-none tracking-[-0.03em] text-slate-50 outline-none"
      >
        {onPodium ? 'Podyumdasın!' : 'Oyun bitti'}
      </h1>

      {me && (
        <div
          className={`mt-7 rounded-2xl px-5 py-7 motion-safe:animate-name-in ${
            onPodium
              ? 'bg-hsd text-white shadow-[0_18px_40px_-16px_rgb(199_0_11/0.55)]'
              : 'border-2 border-slate-700 bg-slate-900 text-slate-50'
          }`}
        >
          <div className="flex items-center justify-between gap-4">
            <p className="text-[3.5rem] font-black leading-none tabular-nums tracking-[-0.04em]">
              {rank}.
            </p>
            {onPodium && <Trophy className="h-12 w-12 shrink-0" aria-hidden="true" />}
          </div>
          <p className="mt-3 text-lg font-semibold [overflow-wrap:anywhere]">
            {onPodium ? nickname : `${leaderboard.length} oyuncu arasında`}
          </p>
          <p className="mt-1 text-2xl font-black tabular-nums">{me.score} puan</p>
        </div>
      )}

      {podium.length > 0 && (
        <div className="mt-9">
          <h2 className="text-lg font-bold text-slate-100">Podyum</h2>
          <ol className="mt-3 divide-y divide-slate-800 border-y border-slate-800">
            {podium.map((player, index) => {
              const isMe = player.id === playerId;
              return (
                <li
                  key={player.id}
                  className={`flex items-center gap-3 px-3 py-3.5 ${isMe ? 'bg-hsd/15' : ''}`}
                  aria-current={isMe || undefined}
                >
                  <span className="w-7 shrink-0 text-lg font-black tabular-nums text-slate-300">
                    {index + 1}.
                  </span>
                  <span className="min-w-0 flex-1 truncate text-base font-semibold text-slate-50">
                    {player.nickname}
                    {isMe && <span className="ml-2 text-sm font-medium text-hsd-bright">sen</span>}
                  </span>
                  <span className="shrink-0 text-base font-bold tabular-nums text-slate-200">
                    {player.score}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      <button
        type="button"
        onClick={leaveGame}
        className="mt-10 flex h-14 w-full cursor-pointer items-center justify-center rounded-xl border-2 border-slate-700 bg-slate-900 text-lg font-bold text-slate-50 transition-colors duration-150 hover:border-slate-500 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-slate-100"
      >
        Yeni oyuna katıl
      </button>
    </section>
  );
}
