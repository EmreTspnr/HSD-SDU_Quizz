import { useEffect, useRef } from 'react';
import { Loader2, SkipForward, Users } from 'lucide-react';
import { TimerBar } from '@/shared/ui';
import { useHostStore } from '../store/useHostStore';
import { endCurrentQuestion } from '../services/hostSocket';

const PROJECTION_OPTION_COLORS: Record<string, string> = {
  A: 'bg-rose-600 border-rose-400/40 text-white',
  B: 'bg-sky-600 border-sky-400/40 text-white',
  C: 'bg-amber-500 border-amber-300/40 text-slate-950',
  D: 'bg-emerald-600 border-emerald-400/40 text-white',
  E: 'bg-violet-600 border-violet-400/40 text-white',
  F: 'bg-teal-600 border-teal-400/40 text-white',
};

const DEFAULT_PROJECTION_OPTION_COLOR = 'bg-slate-700 border-slate-500/40 text-white';

export function HostQuestionScreen() {
  const question = useHostStore((state) => state.currentQuestion);
  const receivedAt = useHostStore((state) => state.questionReceivedAt);
  const answeredCount = useHostStore((state) => state.answeredCount);
  const totalPlayers = useHostStore((state) => state.totalPlayers);
  const isBusy = useHostStore((state) => state.isBusy);

  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, [question?.questionIndex]);

  if (!question || receivedAt === null) return null;

  return (
    <section aria-labelledby="host-question-heading" className="mx-auto w-full max-w-5xl">
      {/* Üst Bilgi Çubuğu */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-base font-extrabold tabular-nums text-slate-300 sm:text-lg">
          Soru {question.questionIndex + 1} / {question.totalQuestions}
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <div
            aria-live="polite"
            aria-atomic="true"
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 text-sm font-bold tabular-nums text-slate-100"
          >
            <Users className="h-4 w-4 text-hsd-bright" aria-hidden="true" />
            <span>
              {answeredCount} / {totalPlayers} cevapladı
            </span>
          </div>

          <button
            type="button"
            disabled={isBusy}
            onClick={endCurrentQuestion}
            className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 text-sm font-bold text-slate-100 transition-colors hover:border-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-100 disabled:opacity-50"
          >
            {isBusy ? (
              <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />
            ) : (
              <SkipForward className="h-4 w-4" aria-hidden="true" />
            )}
            Soruyu Bitir
          </button>
        </div>
      </div>

      {/* Büyük Projeksiyon Soru Başlığı */}
      <h1
        id="host-question-heading"
        ref={headingRef}
        tabIndex={-1}
        className="mt-6 text-[clamp(1.85rem,3.8vw,3.25rem)] font-black leading-tight tracking-[-0.03em] text-slate-50 text-balance [overflow-wrap:anywhere] outline-none"
      >
        {question.text}
      </h1>

      {/* Geri Sayım */}
      <div className="mt-7">
        <TimerBar durationSec={question.durationSec} startedAt={receivedAt} />
      </div>

      {/* Projeksiyon Şıkları (Salondan okunabilir büyük boy, 2..6 şık destekli) */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {question.options.map((option) => (
          <div
            key={option.id}
            className={`flex min-h-28 items-center gap-5 rounded-2xl border p-6 shadow-md sm:min-h-32 ${
              PROJECTION_OPTION_COLORS[option.id] ?? DEFAULT_PROJECTION_OPTION_COLOR
            }`}
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-black/20 text-xl font-black">
              {option.id}
            </span>
            <span className="text-xl font-extrabold leading-snug sm:text-2xl [overflow-wrap:anywhere]">
              {option.text}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
