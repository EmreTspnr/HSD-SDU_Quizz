import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  Loader2,
  PenSquare,
  Play,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { BackButton } from '@/shared/ui';
import { isAdminAuthFailureError } from '@/services/api/adminAuth';
import { extractApiErrorMessage } from '@/services/api/httpClient';
import { quizApi } from '@/services/api/quizApi';
import type { QuizSummary } from '@/shared/contracts';
import { createHostRoom } from '../services/hostSocket';
import { useHostStore } from '../store/useHostStore';

interface HostSetupScreenProps {
  initialQuizId: string | null;
  onUnauthorized?: () => void;
  onOpenBuilder?: () => void;
  backTo?: string;
}

function pickInitialQuizId(
  data: QuizSummary[],
  initialQuizId: string | null,
  current: string,
  appliedInitialQuizIdRef: { current: string | null },
): string {
  if (
    initialQuizId &&
    appliedInitialQuizIdRef.current !== initialQuizId &&
    data.some((q) => q.id === initialQuizId)
  ) {
    appliedInitialQuizIdRef.current = initialQuizId;
    return initialQuizId;
  }
  if (current && data.some((q) => q.id === current && q.questionCount > 0)) {
    return current;
  }
  return data.find((q) => q.questionCount > 0)?.id ?? data[0]?.id ?? '';
}

export function HostSetupScreen({
  initialQuizId,
  onUnauthorized,
  onOpenBuilder,
  backTo = '/',
}: HostSetupScreenProps) {
  const isBusy = useHostStore((state) => state.isBusy);
  const setHostError = useHostStore((state) => state.setError);
  const appliedInitialQuizIdRef = useRef<string | null>(null);
  const [quizzes, setQuizzes] = useState<QuizSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedQuizId, setSelectedQuizId] = useState<string>(initialQuizId ?? '');

  const fetchQuizzes = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await quizApi.list();
      setQuizzes(data);
      setSelectedQuizId((current) =>
        pickInitialQuizId(data, initialQuizId, current, appliedInitialQuizIdRef),
      );
    } catch (err) {
      if (isAdminAuthFailureError(err) && onUnauthorized) {
        onUnauthorized();
        return;
      }
      setLoadError(
        extractApiErrorMessage(
          err,
          'Kayıtlı quiz listesi alınamadı. Backend REST API bağlantısını kontrol edip tekrar dene.',
        ),
      );
    } finally {
      setLoading(false);
    }
  }, [initialQuizId, onUnauthorized]);

  useEffect(() => {
    void fetchQuizzes();
  }, [fetchQuizzes]);

  const handleRetryOrRefresh = () => {
    setHostError(null);
    void fetchQuizzes();
  };

  const handleSelectQuiz = (quiz: QuizSummary) => {
    if (quiz.questionCount === 0) return;
    setHostError(null);
    setSelectedQuizId(quiz.id);
  };

  const selectedQuiz = quizzes.find((q) => q.id === selectedQuizId) ?? null;
  const canStart = Boolean(!isBusy && selectedQuiz && selectedQuiz.questionCount > 0);

  return (
    <section aria-labelledby="host-setup-heading" className="mx-auto w-full max-w-4xl">
      <div className="mb-5">
        <BackButton to={backTo} />
      </div>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1
            id="host-setup-heading"
            className="text-3xl font-black leading-none tracking-[-0.03em] text-slate-50 sm:text-5xl"
          >
            Oda Aç
          </h1>
          <p className="mt-3 text-base text-slate-400 sm:text-lg">
            Projeksiyonda başlatmak istediğin quizi seç, 6 haneli PIN anında oluşsun.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleRetryOrRefresh}
            disabled={loading}
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3.5 text-sm font-semibold text-slate-200 transition-colors hover:border-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${loading ? 'motion-safe:animate-spin' : ''}`}
              aria-hidden="true"
            />
            Yenile
          </button>

          {onOpenBuilder ? (
            <button
              type="button"
              onClick={onOpenBuilder}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 text-sm font-semibold text-slate-100 transition-colors hover:border-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hsd-bright"
            >
              <PenSquare className="h-4 w-4 text-hsd-bright" aria-hidden="true" />
              Quizleri Düzenle
            </button>
          ) : (
            <Link
              to="/builder"
              state={{ from: '/host' }}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 text-sm font-semibold text-slate-100 transition-colors hover:border-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hsd-bright"
            >
              <PenSquare className="h-4 w-4 text-hsd-bright" aria-hidden="true" />
              Quizleri Düzenle
            </Link>
          )}
        </div>
      </div>

      {loadError && (
        <div
          role="alert"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-950/25 p-4"
        >
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" aria-hidden="true" />
            <p className="text-sm text-slate-200">{loadError}</p>
          </div>
          <button
            type="button"
            onClick={handleRetryOrRefresh}
            disabled={loading}
            className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 text-xs font-bold text-amber-200 transition-colors hover:bg-amber-500/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'motion-safe:animate-spin' : ''}`} aria-hidden="true" />
            Tekrar Dene
          </button>
        </div>
      )}

      {/* Kayıtlı Quizler */}
      <div className="mt-8">
        <h2 className="text-sm font-bold text-slate-300">Kayıtlı Quizler</h2>

        {loading && quizzes.length === 0 ? (
          <div className="mt-3 flex items-center justify-center gap-2.5 rounded-2xl border border-slate-800 bg-slate-900/60 py-12 text-slate-300">
            <Loader2 className="h-5 w-5 motion-safe:animate-spin text-hsd-bright" aria-hidden="true" />
            <span className="text-sm font-medium">Quizler yükleniyor…</span>
          </div>
        ) : quizzes.length > 0 ? (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {quizzes.map((quiz) => {
              const hasQuestions = quiz.questionCount > 0;
              const isSelected = selectedQuizId === quiz.id && hasQuestions;
              return (
                <button
                  key={quiz.id}
                  type="button"
                  disabled={!hasQuestions}
                  onClick={() => handleSelectQuiz(quiz)}
                  aria-pressed={isSelected}
                  className={`flex flex-col justify-between rounded-2xl border-2 p-5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hsd-bright ${
                    !hasQuestions
                      ? 'cursor-not-allowed border-slate-800/80 bg-slate-900/40 opacity-70'
                      : isSelected
                        ? 'cursor-pointer border-hsd-bright bg-hsd/15'
                        : 'cursor-pointer border-slate-800 bg-slate-900/70 hover:border-slate-600'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <span className="text-lg font-bold text-slate-50 [overflow-wrap:anywhere]">
                        {quiz.title}
                      </span>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {isSelected && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-hsd px-2.5 py-0.5 text-xs font-bold text-white">
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            Seçili
                          </span>
                        )}
                        <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-slate-200">
                          {quiz.questionCount} soru
                        </span>
                      </div>
                    </div>
                    {quiz.description && (
                      <p className="mt-1.5 line-clamp-2 text-sm text-slate-400 [overflow-wrap:anywhere]">
                        {quiz.description}
                      </p>
                    )}
                    {!hasQuestions && (
                      <p className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Bu quizde henüz soru yok
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        ) : !loadError ? (
          <div className="mt-3 flex flex-col items-center rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 px-5 py-10 text-center">
            <p className="text-base font-semibold text-slate-200">
              Henüz kayıtlı quiz yok.
            </p>
            <p className="mt-1 text-sm text-slate-400">
              Yarışma odası açmak için önce sorularıyla birlikte bir quiz oluştur.
            </p>
            {onOpenBuilder ? (
              <button
                type="button"
                onClick={onOpenBuilder}
                className="mt-5 inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl bg-hsd px-5 text-sm font-bold text-white transition-colors hover:bg-hsd-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-hsd-bright"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                İlk Quizi Oluştur
              </button>
            ) : (
              <Link
                to="/builder"
                state={{ from: '/host' }}
                className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-hsd px-5 text-sm font-bold text-white transition-colors hover:bg-hsd-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-hsd-bright"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                İlk Quizi Oluştur
              </Link>
            )}
          </div>
        ) : null}
      </div>

      {/* Birincil Aksiyon */}
      {quizzes.length > 0 && (
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={!canStart}
            onClick={() => {
              if (selectedQuiz && selectedQuiz.questionCount > 0) {
                createHostRoom(selectedQuiz.id);
              }
            }}
            className="inline-flex h-14 w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-hsd px-7 text-lg font-black text-white shadow-[0_18px_40px_-16px_rgb(199_0_11/0.6)] transition-colors hover:bg-hsd-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-hsd-bright disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500 disabled:shadow-none sm:w-auto"
          >
            {isBusy ? (
              <Loader2 className="h-5 w-5 motion-safe:animate-spin" aria-hidden="true" />
            ) : (
              <Play className="h-5 w-5" aria-hidden="true" />
            )}
            Seçili Quiz ile Oda Aç
          </button>

          {selectedQuiz && selectedQuiz.questionCount === 0 && (
            <p className="text-sm font-medium text-amber-300">
              Bu quizde henüz soru yok. Başlatmak için en az 1 soru eklemelisin.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
