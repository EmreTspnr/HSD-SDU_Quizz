import { useState } from 'react';
import {
  AlertCircle,
  Edit3,
  FileQuestion,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import type { QuizSummary } from '@/shared/contracts';
import { BackButton } from '@/shared/ui';

interface QuizListViewProps {
  quizzes: QuizSummary[];
  loading: boolean;
  loadingQuizId: string | null;
  error: string | null;
  errorTitle?: string;
  deletingId: string | null;
  backTo?: string;
  onRefresh: () => void;
  onCreateNew: () => void;
  onEdit: (quizId: string) => void;
  onHost: (quizId: string) => void;
  onDelete: (quizId: string) => Promise<void> | void;
}

export function QuizListView({
  quizzes,
  loading,
  loadingQuizId,
  error,
  errorTitle = 'İşlem tamamlanamadı',
  deletingId,
  backTo = '/',
  onRefresh,
  onCreateNew,
  onEdit,
  onHost,
  onDelete,
}: QuizListViewProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const isRowBusy = deletingId !== null || loadingQuizId !== null;

  return (
    <section aria-labelledby="builder-list-heading" className="mx-auto w-full max-w-5xl">
      <div className="mb-5">
        <BackButton to={backTo} />
      </div>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1
            id="builder-list-heading"
            className="text-3xl font-black leading-none tracking-[-0.03em] text-slate-50 sm:text-4xl"
          >
            Quizler
          </h1>
          <p className="mt-2 text-base text-slate-400">
            Etkinlik için yeni quiz hazırla ya da mevcut bir quizi canlı başlat.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading || isRowBusy}
            aria-label="Quiz listesini yenile"
            className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3.5 text-sm font-semibold text-slate-200 transition-colors hover:border-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${loading ? 'motion-safe:animate-spin' : ''}`}
              aria-hidden="true"
            />
            Yenile
          </button>

          <button
            type="button"
            onClick={onCreateNew}
            disabled={isRowBusy}
            className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-hsd px-5 text-sm font-bold text-white shadow-[0_14px_30px_-14px_rgb(199_0_11/0.6)] transition-colors hover:bg-hsd-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hsd-bright disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Yeni Quiz
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-6 flex flex-wrap items-start justify-between gap-3 rounded-xl border border-hsd-bright/60 bg-hsd-deep/30 p-4 sm:flex-nowrap"
        >
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-hsd-bright" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-50">{errorTitle}</p>
              <p className="mt-1 text-sm text-slate-300 [overflow-wrap:anywhere]">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading || isRowBusy}
            className="shrink-0 cursor-pointer rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-100 transition-colors hover:border-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Tekrar dene
          </button>
        </div>
      )}

      {loading && quizzes.length === 0 ? (
        <div className="mt-10 flex items-center justify-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 py-16 text-slate-300">
          <Loader2 className="h-5 w-5 motion-safe:animate-spin text-hsd-bright" aria-hidden="true" />
          <span className="text-sm font-medium">Quizler yükleniyor…</span>
        </div>
      ) : quizzes.length === 0 && !error ? (
        <div className="mt-10 flex flex-col items-center rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-16 text-center">
          <FileQuestion className="h-10 w-10 text-slate-500" aria-hidden="true" />
          <h2 className="mt-4 text-xl font-bold text-slate-100">Henüz kayıtlı quiz yok</h2>
          <p className="mt-2 max-w-md text-sm text-slate-400">
            İlk quizi oluşturup sorularını ekle; ardından tek tıkla Host ekranında odayı açabilirsin.
          </p>
          <button
            type="button"
            onClick={onCreateNew}
            className="mt-6 inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl bg-hsd px-5 text-sm font-bold text-white transition-colors hover:bg-hsd-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hsd-bright"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            İlk Quizi Oluştur
          </button>
        </div>
      ) : (
        <ul className="mt-8 divide-y divide-slate-800 rounded-2xl border border-slate-800 bg-slate-900/70">
          {quizzes.map((quiz) => {
            const isConfirming = confirmDeleteId === quiz.id;
            const isDeleting = deletingId === quiz.id;
            const isLoadingEdit = loadingQuizId === quiz.id;
            return (
              <li
                key={quiz.id}
                className="flex flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="line-clamp-2 text-lg font-bold text-slate-50 [overflow-wrap:anywhere]">
                      {quiz.title}
                    </h2>
                    <span className="shrink-0 rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-slate-200">
                      {quiz.questionCount} soru
                    </span>
                  </div>
                  {quiz.description && (
                    <p className="mt-1 line-clamp-2 text-sm text-slate-400 [overflow-wrap:anywhere]">
                      {quiz.description}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {isConfirming ? (
                    <>
                      <span className="mr-1 text-xs font-semibold text-hsd-bright">Silinsin mi?</span>
                      <button
                        type="button"
                        disabled={isDeleting}
                        aria-label={isDeleting ? `${quiz.title} siliniyor` : `${quiz.title} silmeyi onayla`}
                        onClick={async () => {
                          try {
                            await onDelete(quiz.id);
                          } finally {
                            setConfirmDeleteId((current) => (current === quiz.id ? null : current));
                          }
                        }}
                        className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-hsd px-3 text-xs font-bold text-white transition-colors hover:bg-hsd-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hsd-bright disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isDeleting ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 motion-safe:animate-spin" aria-hidden="true" />
                            <span>Siliniyor…</span>
                          </>
                        ) : (
                          'Evet, sil'
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => setConfirmDeleteId(null)}
                        className="inline-flex h-9 cursor-pointer items-center rounded-lg border border-slate-700 bg-slate-800 px-3 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Vazgeç
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={isRowBusy}
                        onClick={() => onHost(quiz.id)}
                        className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-hsd px-4 text-sm font-bold text-white transition-colors hover:bg-hsd-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hsd-bright disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Play className="h-4 w-4" aria-hidden="true" />
                        Başlat
                      </button>
                      <button
                        type="button"
                        disabled={isRowBusy}
                        onClick={() => onEdit(quiz.id)}
                        className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 text-sm font-semibold text-slate-200 transition-colors hover:border-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isLoadingEdit ? (
                          <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />
                        ) : (
                          <Edit3 className="h-4 w-4" aria-hidden="true" />
                        )}
                        Düzenle
                      </button>
                      <button
                        type="button"
                        disabled={isRowBusy}
                        aria-label={`${quiz.title} quizini sil`}
                        onClick={() => setConfirmDeleteId(quiz.id)}
                        className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-slate-800 bg-slate-950/60 text-slate-400 transition-colors hover:border-hsd-bright/60 hover:text-hsd-bright focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hsd-bright disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
