import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Medal, RotateCcw, Trophy } from 'lucide-react';
import hsdLogoWhite from '@/assets/logos/hsd-logo-white.png';
import type { Player } from '@/shared/contracts';
import { useHostStore } from '../store/useHostStore';
import { resetHostedGame } from '../services/hostSocket';
import { PodiumConfetti } from './PodiumConfetti';

interface PodiumSlot {
  rank: 1 | 2 | 3;
  player: Player;
  heightClass: string;
  orderClass: string;
  surfaceClass: string;
}

interface HostPodiumScreenProps {
  onReturnToBuilder?: () => void;
}

export function HostPodiumScreen({ onReturnToBuilder }: HostPodiumScreenProps = {}) {
  const finalResult = useHostStore((state) => state.finalResult);
  const quizTitle = useHostStore((state) => state.quizTitle);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  if (!finalResult) return null;

  const { podium, leaderboard } = finalResult;
  const slots: PodiumSlot[] = [];

  if (podium[0]) {
    slots.push({
      rank: 1,
      player: podium[0],
      heightClass: 'sm:min-h-64',
      orderClass: 'order-1 sm:order-2',
      surfaceClass:
        'bg-hsd text-white shadow-[0_24px_50px_-16px_rgb(199_0_11/0.65)]',
    });
  }
  if (podium[1]) {
    slots.push({
      rank: 2,
      player: podium[1],
      heightClass: 'sm:min-h-52',
      orderClass: 'order-2 sm:order-1',
      surfaceClass: 'border-2 border-slate-700 bg-slate-900 text-slate-50',
    });
  }
  if (podium[2]) {
    slots.push({
      rank: 3,
      player: podium[2],
      heightClass: 'sm:min-h-44',
      orderClass: 'order-3 sm:order-3',
      surfaceClass: 'border-2 border-slate-800 bg-slate-900/75 text-slate-100',
    });
  }

  const remainingPlayers = leaderboard.slice(3);

  return (
    <section aria-labelledby="host-podium-heading" className="mx-auto w-full max-w-5xl">
      <PodiumConfetti />
      <div className="flex flex-col items-center text-center">
        <img
          src={hsdLogoWhite}
          alt="HSD - Huawei Student Developers"
          width={1024}
          height={296}
          className="mb-5 h-9 w-auto shrink-0 sm:h-11"
        />
        <h1
          id="host-podium-heading"
          ref={headingRef}
          tabIndex={-1}
          className="text-4xl font-black leading-none tracking-[-0.03em] text-slate-50 outline-none sm:text-6xl"
        >
          Final Podyumu
        </h1>
        {quizTitle && (
          <p className="mt-3 text-lg font-semibold text-slate-400 [overflow-wrap:anywhere]">
            {quizTitle}
          </p>
        )}
      </div>

      {/* 3 Basamaklı Podyum (Masaüstünde 2 - 1 - 3 dizilimi) */}
      {slots.length > 0 ? (
        <ol className="mt-10 grid items-end gap-5 sm:grid-cols-3">
          {slots.map((slot) => (
            <li
              key={slot.player.id}
              className={`flex flex-col justify-between rounded-2xl p-6 text-center motion-safe:animate-name-in ${slot.heightClass} ${slot.orderClass} ${slot.surfaceClass}`}
            >
              <div className="flex flex-col items-center">
                {slot.rank === 1 ? (
                  <Trophy className="h-12 w-12 text-amber-300" aria-hidden="true" />
                ) : (
                  <Medal
                    className={`h-9 w-9 ${slot.rank === 2 ? 'text-slate-300' : 'text-amber-500'}`}
                    aria-hidden="true"
                  />
                )}
                <span className="mt-2 text-4xl font-black leading-none tabular-nums">
                  {slot.rank}.
                </span>
              </div>

              <div className="mt-6">
                <p className="text-2xl font-black leading-tight [overflow-wrap:anywhere]">
                  {slot.player.nickname}
                </p>
                <p
                  className={`mt-2 text-lg font-extrabold tabular-nums ${
                    slot.rank === 1 ? 'text-white/90' : 'text-slate-300'
                  }`}
                >
                  {slot.player.score} puan
                </p>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <div className="mt-10 rounded-2xl border border-slate-800 bg-slate-900/60 p-10 text-center text-slate-300">
          Bu oyunda sıralamaya giren oyuncu olmadı.
        </div>
      )}

      {/* 4. sıradan itibaren diğer oyuncular */}
      {remainingPlayers.length > 0 && (
        <div className="mx-auto mt-10 max-w-2xl">
          <h2 className="text-base font-bold text-slate-200">Tüm Sıralama</h2>
          <ol className="mt-3 divide-y divide-slate-800 rounded-2xl border border-slate-800 bg-slate-900/70">
            {remainingPlayers.map((player, index) => (
              <li key={player.id} className="flex items-center gap-3 px-4 py-3">
                <span className="w-8 shrink-0 text-sm font-black tabular-nums text-slate-400">
                  {index + 4}.
                </span>
                <span className="min-w-0 flex-1 truncate text-base font-semibold text-slate-100">
                  {player.nickname}
                </span>
                <span className="shrink-0 text-base font-bold tabular-nums text-slate-200">
                  {player.score} puan
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Aksiyonlar */}
      <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={resetHostedGame}
          className="inline-flex h-13 cursor-pointer items-center gap-2 rounded-xl bg-hsd px-6 text-base font-black text-white shadow-[0_14px_30px_-14px_rgb(199_0_11/0.6)] transition-colors hover:bg-hsd-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-hsd-bright"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Yeni Oyun Aç
        </button>

        {onReturnToBuilder ? (
          <button
            type="button"
            onClick={() => {
              resetHostedGame();
              onReturnToBuilder();
            }}
            className="inline-flex h-13 cursor-pointer items-center rounded-xl border-2 border-slate-700 bg-slate-900 px-6 text-base font-bold text-slate-100 transition-colors hover:border-slate-500 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-slate-100"
          >
            Quizlere Dön
          </button>
        ) : (
          <Link
            to="/builder"
            onClick={resetHostedGame}
            className="inline-flex h-13 items-center rounded-xl border-2 border-slate-700 bg-slate-900 px-6 text-base font-bold text-slate-100 transition-colors hover:border-slate-500 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-slate-100"
          >
            Quizlere Dön
          </Link>
        )}
      </div>
    </section>
  );
}
