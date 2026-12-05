import { useEffect, useRef } from 'react';
import { ArrowRight, Check, Flame, Loader2, Trophy } from 'lucide-react';
import { useHostStore } from '../store/useHostStore';
import { goToNextQuestion } from '../services/hostSocket';

const BAR_COLORS: Record<string, { fill: string; badge: string }> = {
  A: { fill: 'bg-rose-600', badge: 'bg-rose-600 text-white' },
  B: { fill: 'bg-sky-600', badge: 'bg-sky-600 text-white' },
  C: { fill: 'bg-amber-500', badge: 'bg-amber-500 text-slate-950' },
  D: { fill: 'bg-emerald-600', badge: 'bg-emerald-600 text-white' },
  E: { fill: 'bg-violet-600', badge: 'bg-violet-600 text-white' },
  F: { fill: 'bg-teal-600', badge: 'bg-teal-600 text-white' },
};

const DEFAULT_BAR_COLOR = { fill: 'bg-slate-600', badge: 'bg-slate-700 text-white' };

const GRID_COLS_BY_COUNT: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-4',
  5: 'grid-cols-5',
  6: 'grid-cols-6',
};

export function HostResultScreen() {
  const question = useHostStore((state) => state.currentQuestion);
  const result = useHostStore((state) => state.questionResult);
  const totalQuestions = useHostStore((state) => state.totalQuestions);
  const isBusy = useHostStore((state) => state.isBusy);

  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, [result?.questionIndex]);

  if (!result || !question) return null;

  const isLastQuestion = result.questionIndex + 1 >= totalQuestions;
  const correctOption = question.options.find((opt) => opt.id === result.correctOptionId);
  const counts = question.options.map((opt) => result.optionCounts[opt.id] ?? 0);
  const maxCount = Math.max(1, ...counts);
  const totalAnswers = counts.reduce((sum, n) => sum + n, 0);
  const topPlayers = result.leaderboard.slice(0, 6);
  const gridColsClass = GRID_COLS_BY_COUNT[question.options.length];

  return (
    <section aria-labelledby="host-result-heading" className="mx-auto w-full max-w-5xl">
      {/* Üst Başlık ve Sonraki Soru Butonu */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold tabular-nums text-slate-400">
            Soru {result.questionIndex + 1} / {totalQuestions} sonucu
          </p>
          <h1
            id="host-result-heading"
            ref={headingRef}
            tabIndex={-1}
            className="mt-1.5 text-2xl font-black leading-tight tracking-[-0.02em] text-slate-50 text-balance [overflow-wrap:anywhere] outline-none sm:text-3xl"
          >
            {question.text}
          </h1>
        </div>

        <button
          type="button"
          disabled={isBusy}
          onClick={goToNextQuestion}
          className="inline-flex h-13 w-full shrink-0 cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-hsd px-6 text-base font-black text-white shadow-[0_14px_30px_-14px_rgb(199_0_11/0.6)] transition-colors hover:bg-hsd-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-hsd-bright disabled:opacity-50 sm:w-auto"
        >
          {isBusy ? (
            <Loader2 className="h-5 w-5 motion-safe:animate-spin" aria-hidden="true" />
          ) : isLastQuestion ? (
            <>
              <Trophy className="h-5 w-5" aria-hidden="true" />
              Final Podyumunu Göster
            </>
          ) : (
            <>
              Sonraki Soru
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </>
          )}
        </button>
      </div>

      {/* Doğru Cevap Özeti */}
      {correctOption && (
        <div className="mt-6 flex items-center gap-3 rounded-2xl border border-emerald-500/50 bg-emerald-950/35 px-5 py-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-slate-950">
            <Check className="h-5 w-5 stroke-[3]" aria-hidden="true" />
          </span>
          <p className="text-lg font-extrabold text-slate-50 sm:text-xl [overflow-wrap:anywhere]">
            Doğru cevap: <span className="text-emerald-300">{correctOption.id}</span> —{' '}
            {correctOption.text}
          </p>
        </div>
      )}

      {/* Dağılım Grafiği + Liderlik Tablosu */}
      <div className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        {/* Şık Dağılım Grafiği */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/75 p-4 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-100">Cevap Dağılımı</h2>
            <span className="text-xs font-semibold tabular-nums text-slate-400">
              {totalAnswers} toplam cevap
            </span>
          </div>

          <div
            className={`mt-6 grid h-56 items-end gap-3 pt-6 sm:gap-4 ${gridColsClass ?? ''}`}
            style={
              gridColsClass
                ? undefined
                : {
                    gridTemplateColumns: `repeat(${Math.max(1, question.options.length)}, minmax(0, 1fr))`,
                  }
            }
          >
            {question.options.map((opt) => {
              const count = result.optionCounts[opt.id] ?? 0;
              const isCorrect = opt.id === result.correctOptionId;
              const heightPct = count === 0 ? 6 : Math.max(14, Math.round((count / maxCount) * 100));
              const colors = BAR_COLORS[opt.id] ?? DEFAULT_BAR_COLOR;

              return (
                <div key={opt.id} className="flex h-full flex-col items-center justify-end gap-2">
                  <span className="flex items-center gap-1 text-lg font-black tabular-nums text-slate-100">
                    {isCorrect && (
                      <Check className="h-4 w-4 stroke-[3] text-emerald-400" aria-hidden="true" />
                    )}
                    {count}
                  </span>

                  <div className="flex h-36 w-full items-end">
                    <div
                      className={`w-full rounded-t-xl transition-all duration-300 ${colors.fill} ${
                        isCorrect ? 'ring-2 ring-emerald-300' : 'opacity-45'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>

                  <span
                    className={`flex h-9 w-full items-center justify-center rounded-lg text-sm font-black ${colors.badge} ${
                      isCorrect ? '' : 'opacity-60'
                    }`}
                  >
                    {opt.id}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Güncel Liderlik Tablosu */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4 sm:p-6">
          <h2 className="text-base font-bold text-slate-100">
            {result.leaderboard.length > 6 ? 'Sıralama (İlk 6)' : 'Sıralama'}
          </h2>

          {topPlayers.length === 0 ? (
            <p className="mt-6 text-sm text-slate-400">Henüz puan alan oyuncu yok.</p>
          ) : (
            <ol className="mt-4 divide-y divide-slate-800">
              {topPlayers.map((player, index) => (
                <li
                  key={player.id}
                  className="flex items-center gap-3 py-3 first:pt-1 last:pb-0"
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-black tabular-nums ${
                      index === 0
                        ? 'bg-hsd text-white'
                        : 'bg-slate-800 text-slate-200'
                    }`}
                  >
                    {index + 1}
                  </span>

                  <span className="min-w-0 flex-1 truncate text-base font-bold text-slate-50">
                    {player.nickname}
                  </span>

                  {player.streak >= 2 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-xs font-bold tabular-nums text-amber-300">
                      <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                      {player.streak}x
                    </span>
                  )}

                  <span className="shrink-0 text-base font-black tabular-nums text-slate-100">
                    {player.score}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </section>
  );
}
