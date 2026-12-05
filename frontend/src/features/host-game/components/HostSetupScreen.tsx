import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { quizApi } from '@/services/api/quizApi';
import type { QuizSummary } from '@/shared/contracts';
import { createHostRoom } from '../services/hostSocket';
import { useHostStore } from '../store/useHostStore';

interface HostSetupScreenProps {
  initialQuizId: string | null;
}

export function HostSetupScreen({ initialQuizId }: HostSetupScreenProps) {
  const isBusy = useHostStore((state) => state.isBusy);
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
      setSelectedQuizId((current) => {
        if (current && data.some((q) => q.id === current)) return current;
        if (initialQuizId && data.some((q) => q.id === initialQuizId)) return initialQuizId;
        return data[0]?.id ?? current;
      });
    } catch {
      setLoadError(
        'Kayıtlı quiz listesi alınamadı. Backend REST API çalışmıyorsa aşağıdaki demo quiz ile test edebilirsin.',
      );
    } finally {
      setLoading(false);
    }
  }, [initialQuizId]);

  useEffect(() => {
    void fetchQuizzes();
  }, [fetchQuizzes]);

  return (
    <section aria-labelledby="host-setup-heading" className="mx-auto w-full max-w-4xl">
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

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void fetchQuizzes()}
            disabled={loading}
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3.5 text-sm font-semibold text-slate-200 transition-colors hover:border-slate-600 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${loading ? 'motion-safe:animate-spin' : ''}`}
              aria-hidden="true"
            />
            Yenile
          </button>

          <Link
            to="/builder"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 text-sm font-semibold text-slate-100 transition-colors hover:border-slate-500"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Yeni Quiz Yaz
          </Link>
        </div>
      </div>

      {loadError && (
        <div
          role="alert"
          className="mt-6 flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-950/25 p-4"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" aria-hidden="true" />
          <p className="text-sm text-slate-200">{loadError}</p>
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
              const isSelected = selectedQuizId === quiz.id;
              return (
                <button
                  key={quiz.id}
                  type="button"
                  onClick={() => setSelectedQuizId(quiz.id)}
                  aria-pressed={isSelected}
                  className={`flex cursor-pointer flex-col justify-between rounded-2xl border-2 p-5 text-left transition-colors ${
                    isSelected
                      ? 'border-hsd-bright bg-hsd/15'
                      : 'border-slate-800 bg-slate-900/70 hover:border-slate-600'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <span className="text-lg font-bold text-slate-50 [overflow-wrap:anywhere]">
                        {quiz.title}
                      </span>
                      <span className="shrink-0 rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-slate-200">
                        {quiz.questionCount} soru
                      </span>
                    </div>
                    {quiz.description && (
                      <p className="mt-1.5 line-clamp-2 text-sm text-slate-400">
                        {quiz.description}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="mt-3 rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 px-5 py-8 text-center">
            <p className="text-sm text-slate-300">
              Veritabanında henüz quiz bulunamadı.{' '}
              <Link to="/builder" className="font-bold text-hsd-bright underline underline-offset-4">
                Quiz Oluşturucu
              </Link>{' '}
              ile yeni quiz ekleyebilir veya aşağıdaki demo quizi açabilirsin.
            </p>
          </div>
        )}
      </div>

      {/* Aksiyon butonları */}
      <div className="mt-8 flex flex-wrap items-center gap-3">
        {selectedQuizId && (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => createHostRoom(selectedQuizId)}
            className="inline-flex h-14 cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-hsd px-7 text-lg font-black text-white shadow-[0_18px_40px_-16px_rgb(199_0_11/0.6)] transition-colors hover:bg-hsd-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-hsd-bright disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isBusy ? (
              <Loader2 className="h-5 w-5 motion-safe:animate-spin" aria-hidden="true" />
            ) : (
              <Play className="h-5 w-5" aria-hidden="true" />
            )}
            Seçili Quiz ile Oda Aç
          </button>
        )}

        <button
          type="button"
          disabled={isBusy}
          onClick={() => createHostRoom('quiz_01')}
          className="inline-flex h-14 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-slate-700 bg-slate-900 px-6 text-base font-bold text-slate-100 transition-colors hover:border-slate-500 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Sparkles className="h-4 w-4 text-hsd-bright" aria-hidden="true" />
          Demo Quiz ile Başlat (quiz_01)
        </button>
      </div>
    </section>
  );
}
