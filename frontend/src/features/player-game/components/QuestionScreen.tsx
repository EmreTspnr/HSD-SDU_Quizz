import { AlertCircle, CheckCircle2, Clock, Loader2 } from 'lucide-react';
import { OptionTile, TimerBar } from '@/shared/ui';
import type { QuestionOption } from '@/shared/contracts';
import { usePlayerStore } from '../store/usePlayerStore';
import { submitAnswer } from '../services/playerSocket';
import { useTimeUp } from './useTimeUp';
import { StatusNote } from './StatusNote';

/**
 * Aktif soru. Sayfa bu bileşeni `key={questionIndex}` ile render eder,
 * böylece her yeni soruda yerel durum (süre doldu vb.) sıfırlanır.
 */
export function QuestionScreen() {
  const question = usePlayerStore((state) => state.currentQuestion);
  const receivedAt = usePlayerStore((state) => state.questionReceivedAt);
  const selectedOption = usePlayerStore((state) => state.selectedOption);
  const answerStatus = usePlayerStore((state) => state.answerStatus);
  const gameError = usePlayerStore((state) => state.gameError);
  const online = usePlayerStore((state) => state.connection === 'online');
  const timeUp = useTimeUp(receivedAt, question?.durationSec ?? 0);

  if (!question || receivedAt === null) return null;

  const selected = question.options.find((option) => option.id === selectedOption) ?? null;
  const canAnswer = answerStatus === 'idle' && !timeUp;
  const isAnswered = answerStatus === 'sending' || answerStatus === 'answered';

  return (
    <section aria-labelledby="question-text">
      <p className="text-sm font-semibold tabular-nums text-slate-300">
        Soru {question.questionIndex + 1}/{question.totalQuestions}
      </p>

      <h1
        id="question-text"
        className="mt-2 text-[1.625rem] font-extrabold leading-tight tracking-[-0.02em] text-slate-50 text-balance"
      >
        {question.text}
      </h1>

      <div className="mt-5">
        <TimerBar durationSec={question.durationSec} startedAt={receivedAt} />
      </div>

      <div className="mt-6">
        {canAnswer && (
          // Bağlantı koptuysa şıklar görünür kalır ama basılamaz (üstte bağlantı şeridi var)
          <div
            role="group"
            aria-label="Şıklar"
            aria-disabled={!online || undefined}
            className={`grid gap-3 transition-opacity duration-200 ${online ? '' : 'opacity-50'}`}
          >
            {question.options.map((option) => (
              <OptionTile
                key={option.id}
                id={option.id}
                text={option.text}
                disabled={!online}
                onClick={() => submitAnswer(option.id)}
              />
            ))}
          </div>
        )}

        {isAnswered && (
          <AnsweredPanel option={selected} confirmed={answerStatus === 'answered'} />
        )}

        {answerStatus === 'rejected' && (
          <RejectedPanel option={selected} message={gameError} />
        )}

        {answerStatus === 'idle' && timeUp && <TimeUpPanel />}
      </div>
    </section>
  );
}

function AnsweredPanel({
  option,
  confirmed,
}: {
  option: QuestionOption | null;
  confirmed: boolean;
}) {
  return (
    <div>
      {option && <OptionTile id={option.id} text={option.text} selected disabled />}
      <p
        className={`${option ? 'mt-5' : ''} flex items-center gap-2.5 text-xl font-bold text-slate-50`}
        role="status"
      >
        {confirmed ? (
          <>
            <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-400" aria-hidden="true" />
            Cevabın alındı
          </>
        ) : (
          <>
            <Loader2
              className="h-6 w-6 shrink-0 text-slate-300 motion-safe:animate-spin"
              aria-hidden="true"
            />
            Gönderiliyor…
          </>
        )}
      </p>
      {confirmed && (
        <StatusNote>Süre bitince ya da herkes cevaplayınca sonucu göreceksin.</StatusNote>
      )}
    </div>
  );
}

function RejectedPanel({
  option,
  message,
}: {
  option: QuestionOption | null;
  message: string | null;
}) {
  return (
    <div>
      {option && (
        <div className="opacity-60">
          <OptionTile id={option.id} text={option.text} disabled />
        </div>
      )}
      <div
        role="alert"
        className="mt-5 flex items-start gap-3 rounded-xl border border-hsd-bright/60 bg-hsd-deep/30 p-4"
      >
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-hsd-bright" aria-hidden="true" />
        <div>
          <p className="text-base font-semibold text-slate-50">Cevabın kaydedilmedi</p>
          {message && <p className="mt-1 text-base text-slate-300">{message}</p>}
        </div>
      </div>
      <StatusNote>Sonuç birazdan burada görünecek.</StatusNote>
    </div>
  );
}

function TimeUpPanel() {
  return (
    <div role="status">
      <div className="flex items-center gap-3 rounded-2xl bg-slate-800 px-5 py-7">
        <Clock className="h-8 w-8 shrink-0 text-slate-300" aria-hidden="true" />
        <div>
          <p className="text-2xl font-black tracking-[-0.02em] text-slate-50">Süre doldu</p>
          <p className="mt-1 text-base text-slate-300">Bu soruya cevap vermedin.</p>
        </div>
      </div>
      <StatusNote>Sonuç birazdan burada görünecek.</StatusNote>
    </div>
  );
}
