import { useEffect, useRef } from 'react';
import { CheckCircle2, Clock, Flame, Loader2, XCircle } from 'lucide-react';
import { OPTION_COLORS } from '@/shared/ui';
import type { QuestionOption } from '@/shared/contracts';
import { usePlayerStore } from '../store/usePlayerStore';
import { StatusNote } from './StatusNote';

/** Soru bitti: game:question_ended + player:question_result */
export function ResultScreen() {
  const question = usePlayerStore((state) => state.currentQuestion);
  const result = usePlayerStore((state) => state.lastResult);
  const answerStatus = usePlayerStore((state) => state.answerStatus);
  const correctOptionId = usePlayerStore((state) => state.correctOptionId);
  const selectedOptionId = usePlayerStore((state) => state.selectedOption);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Sonuç geldiğinde ekran okuyucu ve klavye odağı başlığa gelsin
  useEffect(() => {
    if (result) headingRef.current?.focus();
  }, [result]);

  if (!result) {
    return (
      <p className="flex items-center gap-3 text-xl font-bold text-slate-100" role="status">
        <Loader2 className="h-6 w-6 text-slate-300 motion-safe:animate-spin" aria-hidden="true" />
        Sonuçlar hesaplanıyor…
      </p>
    );
  }

  // Backend cevapsız oyuncuya da isCorrect:false gönderir; ayrımı cevap durumundan yaparız.
  // (Yeniden bağlanınca bu durum player:rejoined.hasAnswered'dan gelir.)
  const didAnswer = answerStatus === 'answered';
  const verdict = result.isCorrect ? 'correct' : didAnswer ? 'wrong' : 'missed';
  const findOption = (id: string | null) =>
    question?.options.find((option) => option.id === id) ?? null;
  const myOption = didAnswer ? findOption(selectedOptionId) : null;
  // Doğru bildiyse doğru cevap zaten kendi cevabı; ayrıca gösterme
  const correctOption = result.isCorrect ? null : findOption(correctOptionId);
  const isLastQuestion = question
    ? question.questionIndex + 1 >= question.totalQuestions
    : false;

  const VERDICT = {
    correct: {
      title: 'Doğru!',
      Icon: CheckCircle2,
      slab: 'bg-emerald-700 text-white',
      icon: 'text-white',
    },
    wrong: {
      title: 'Yanlış',
      Icon: XCircle,
      slab: 'bg-slate-800 text-slate-50',
      icon: 'text-hsd-bright',
    },
    missed: {
      title: 'Cevap vermedin',
      Icon: Clock,
      slab: 'bg-slate-800 text-slate-50',
      icon: 'text-slate-300',
    },
  }[verdict];

  return (
    <section aria-labelledby="result-heading">
      {question && (
        <p className="text-sm font-semibold tabular-nums text-slate-300">
          Soru {question.questionIndex + 1}/{question.totalQuestions} sonucu
        </p>
      )}

      <div className={`mt-3 rounded-2xl px-5 py-7 motion-safe:animate-name-in ${VERDICT.slab}`}>
        <h1
          id="result-heading"
          ref={headingRef}
          tabIndex={-1}
          className="flex items-center gap-3 text-[2.25rem] font-black leading-none tracking-[-0.03em] outline-none"
        >
          <VERDICT.Icon className={`h-9 w-9 shrink-0 ${VERDICT.icon}`} aria-hidden="true" />
          {VERDICT.title}
        </h1>
        <p className="mt-4 text-[2.75rem] font-black leading-none tabular-nums tracking-[-0.03em]">
          +{result.earnedPoints}
          <span className="ml-2 text-xl font-bold tracking-normal opacity-80">puan</span>
        </p>
      </div>

      {(myOption || correctOption) && (
        <dl className="mt-6 space-y-4">
          {myOption && <AnswerRow label="Senin cevabın" option={myOption} />}
          {correctOption && <AnswerRow label="Doğru cevap" option={correctOption} />}
        </dl>
      )}

      <dl className="mt-6 divide-y divide-slate-800 border-t border-slate-800">
        <div className="flex items-baseline justify-between py-3.5">
          <dt className="text-base text-slate-300">Toplam puan</dt>
          <dd className="text-xl font-bold tabular-nums text-slate-50">{result.totalScore}</dd>
        </div>
        <div className="flex items-baseline justify-between py-3.5">
          <dt className="text-base text-slate-300">Sıran</dt>
          <dd className="text-xl font-bold tabular-nums text-slate-50">{result.rank}.</dd>
        </div>
        {result.streak >= 2 && (
          <div className="flex items-baseline justify-between py-3.5">
            <dt className="text-base text-slate-300">Seri</dt>
            <dd className="flex items-center gap-1.5 text-xl font-bold tabular-nums text-amber-300">
              <Flame className="h-5 w-5 self-center" aria-hidden="true" />
              {result.streak} doğru üst üste
            </dd>
          </div>
        )}
      </dl>

      <StatusNote>
        {isLastQuestion
          ? 'Son soru buydu. Final sıralaması birazdan gelecek.'
          : 'Host sonraki soruya geçince devam edeceğiz.'}
      </StatusNote>
    </section>
  );
}

/** Etiket + renkli şık harfi + şık metni (ör. "Senin cevabın: [A] Python") */
function AnswerRow({ label, option }: { label: string; option: QuestionOption }) {
  return (
    <div>
      <dt className="text-sm font-semibold text-slate-300">{label}</dt>
      <dd className="mt-2 flex items-center gap-3 text-lg font-bold text-slate-50">
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-base font-black ${
            // C (sarı) kendi koyu metin rengini OPTION_COLORS'tan alır
            option.id === 'C' ? '' : 'text-white'
          } ${OPTION_COLORS[option.id]}`}
          aria-hidden="true"
        >
          {option.id}
        </span>
        <span className="sr-only">{option.id} şıkkı: </span>
        <span className="min-w-0 [overflow-wrap:anywhere]">{option.text}</span>
      </dd>
    </div>
  );
}
