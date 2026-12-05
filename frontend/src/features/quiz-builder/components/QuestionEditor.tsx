import { useEffect, useRef } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Clock,
  Copy,
  Loader2,
  Play,
  Plus,
  Save,
  Trash2,
  Trophy,
} from 'lucide-react';
import type { OptionId } from '@/shared/contracts';
import {
  createEmptyQuestion,
  DURATION_PRESETS,
  isQuestionValid,
  OPTION_IDS,
  POINT_PRESETS,
  type QuestionDraft,
  type QuizDraft,
} from '../types/builderTypes';

const OPTION_ACCENT: Record<OptionId, { badge: string; border: string; ring: string }> = {
  A: {
    badge: 'bg-rose-600 text-white',
    border: 'border-rose-500/40 focus-within:border-rose-400',
    ring: 'border-rose-400 bg-rose-950/35',
  },
  B: {
    badge: 'bg-sky-600 text-white',
    border: 'border-sky-500/40 focus-within:border-sky-400',
    ring: 'border-sky-400 bg-sky-950/35',
  },
  C: {
    badge: 'bg-amber-500 text-slate-950',
    border: 'border-amber-400/40 focus-within:border-amber-300',
    ring: 'border-amber-400 bg-amber-950/30',
  },
  D: {
    badge: 'bg-emerald-600 text-white',
    border: 'border-emerald-500/40 focus-within:border-emerald-400',
    ring: 'border-emerald-400 bg-emerald-950/35',
  },
};

interface QuestionEditorProps {
  draft: QuizDraft;
  selectedIndex: number;
  saving: boolean;
  savingAction?: 'save' | 'launch' | null;
  error: string | null;
  onChangeDraft: (next: QuizDraft) => void;
  onSelectIndex: (index: number) => void;
  onBack: () => void;
  onSave: (launchAfterSave: boolean) => void;
}

export function QuestionEditor({
  draft,
  selectedIndex,
  saving,
  savingAction = null,
  error,
  onChangeDraft,
  onSelectIndex,
  onBack,
  onSave,
}: QuestionEditorProps) {
  const errorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (error) {
      errorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [error]);

  const safeIndex = Math.min(Math.max(selectedIndex, 0), draft.questions.length - 1);
  const activeQuestion = draft.questions[safeIndex];

  const updateQuestion = (updater: (q: QuestionDraft) => QuestionDraft) => {
    const nextQuestions = draft.questions.map((q, i) => (i === safeIndex ? updater(q) : q));
    onChangeDraft({ ...draft, questions: nextQuestions });
  };

  const addQuestion = () => {
    if (draft.questions.length >= 50) return;
    const nextQuestions = [...draft.questions, createEmptyQuestion()];
    onChangeDraft({ ...draft, questions: nextQuestions });
    onSelectIndex(nextQuestions.length - 1);
  };

  const duplicateQuestion = (index: number) => {
    if (draft.questions.length >= 50) return;
    const source = draft.questions[index];
    const copy: QuestionDraft = {
      ...source,
      localKey: `copy_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      options: { ...source.options },
    };
    const nextQuestions = [...draft.questions];
    nextQuestions.splice(index + 1, 0, copy);
    onChangeDraft({ ...draft, questions: nextQuestions });
    onSelectIndex(index + 1);
  };

  const removeQuestion = (index: number) => {
    if (draft.questions.length <= 1) return;
    const nextQuestions = draft.questions.filter((_, i) => i !== index);
    onChangeDraft({ ...draft, questions: nextQuestions });
    onSelectIndex(Math.max(0, index - 1));
  };

  const moveQuestion = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= draft.questions.length) return;
    const nextQuestions = [...draft.questions];
    const [item] = nextQuestions.splice(index, 1);
    nextQuestions.splice(target, 0, item);
    onChangeDraft({ ...draft, questions: nextQuestions });
    onSelectIndex(target);
  };

  const completedCount = draft.questions.filter(isQuestionValid).length;

  return (
    <section aria-labelledby="editor-heading" className="mx-auto w-full max-w-6xl">
      {/* Üst aksiyon çubuğu */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-5">
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3.5 text-sm font-semibold text-slate-200 transition-colors hover:border-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-100"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Quizler
          </button>
          <h1
            id="editor-heading"
            className="text-xl font-black tracking-[-0.02em] text-slate-50 sm:text-2xl"
          >
            {draft.id ? 'Quizi Düzenle' : 'Yeni Quiz'}
          </h1>
          <span className="rounded-full border border-slate-800 bg-slate-900 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-slate-300">
            {completedCount}/{draft.questions.length} hazır
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={saving}
            onClick={() => onSave(false)}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 text-sm font-bold text-slate-100 transition-colors hover:border-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving && savingAction !== 'launch' ? (
              <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />
            ) : (
              <Save className="h-4 w-4" aria-hidden="true" />
            )}
            Kaydet
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => onSave(true)}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-hsd px-4 text-sm font-bold text-white shadow-[0_14px_30px_-14px_rgb(199_0_11/0.6)] transition-colors hover:bg-hsd-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hsd-bright disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving && savingAction === 'launch' ? (
              <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />
            ) : (
              <Play className="h-4 w-4" aria-hidden="true" />
            )}
            Kaydet ve Başlat
          </button>
        </div>
      </div>

      {error && (
        <div
          ref={errorRef}
          role="alert"
          className="mt-5 flex items-start gap-3 rounded-xl border border-hsd-bright/60 bg-hsd-deep/30 p-4"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-hsd-bright" aria-hidden="true" />
          <p className="text-sm font-medium text-slate-100 [overflow-wrap:anywhere]">{error}</p>
        </div>
      )}

      {/* Quiz başlık & açıklama */}
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <label htmlFor="quiz-title" className="block text-sm font-semibold text-slate-200">
            Quiz başlığı
          </label>
          <input
            id="quiz-title"
            type="text"
            maxLength={100}
            value={draft.title}
            onChange={(e) => onChangeDraft({ ...draft, title: e.target.value })}
            placeholder="Örn: HSD SDU Cloud & Web Gecesi"
            className="mt-1.5 h-12 w-full rounded-xl border border-slate-700 bg-slate-900 px-4 text-base font-semibold text-slate-50 placeholder:text-slate-500 focus:border-hsd-bright focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hsd-bright"
          />
        </div>

        <div className="min-w-0">
          <label htmlFor="quiz-desc" className="block text-sm font-semibold text-slate-200">
            Kısa açıklama <span className="font-normal text-slate-400">(opsiyonel)</span>
          </label>
          <input
            id="quiz-desc"
            type="text"
            maxLength={300}
            value={draft.description}
            onChange={(e) => onChangeDraft({ ...draft, description: e.target.value })}
            placeholder="Etkinlik konusu veya zorluk notu"
            className="mt-1.5 h-12 w-full rounded-xl border border-slate-700 bg-slate-900 px-4 text-base text-slate-100 placeholder:text-slate-500 focus:border-hsd-bright focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hsd-bright"
          />
        </div>
      </div>

      {/* Ana çalışma alanı: Sol soru listesi + Sağ soru düzenleyici */}
      <div className="mt-8 grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        {/* Sol Soru Rayı */}
        <aside aria-label="Soru listesi" className="flex min-w-0 flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-200">
              Sorular <span className="tabular-nums text-slate-400">({draft.questions.length})</span>
            </h2>
            <button
              type="button"
              onClick={addQuestion}
              disabled={draft.questions.length >= 50}
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg bg-slate-800 px-2.5 text-xs font-bold text-slate-100 transition-colors hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Soru ekle
            </button>
          </div>

          <ol className="flex flex-row gap-2 overflow-x-auto pb-1 lg:max-h-[60vh] lg:flex-col lg:overflow-y-auto lg:overflow-x-visible lg:pb-0 lg:pr-1">
            {draft.questions.map((q, index) => {
              const isSelected = index === safeIndex;
              const valid = isQuestionValid(q);
              return (
                <li key={q.localKey} className="w-44 shrink-0 lg:w-full">
                  <button
                    type="button"
                    onClick={() => onSelectIndex(index)}
                    aria-current={isSelected ? 'step' : undefined}
                    className={`flex w-full cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hsd-bright ${
                      isSelected
                        ? 'border-hsd-bright bg-hsd/15 text-slate-50'
                        : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-black tabular-nums ${
                        isSelected ? 'bg-hsd text-white' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">
                        {q.text.trim() || 'Boş soru'}
                      </p>
                      <p className="mt-0.5 flex items-center gap-2 text-xs tabular-nums text-slate-400">
                        <span>{q.durationSec} sn</span>
                        <span>·</span>
                        <span className={valid ? 'text-emerald-400' : 'text-amber-300'}>
                          {valid ? 'Hazır' : 'Eksik'}
                        </span>
                      </p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ol>
        </aside>

        {/* Aktif Soru Düzenleyicisi */}
        {activeQuestion && (
          <div className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <h2 className="text-lg font-black tabular-nums text-slate-50">
                Soru {safeIndex + 1}
              </h2>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Soruyu yukarı taşı"
                  disabled={safeIndex === 0}
                  onClick={() => moveQuestion(safeIndex, -1)}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-800 bg-slate-950/60 text-slate-300 transition-colors hover:border-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-100 disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ArrowUp className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Soruyu aşağı taşı"
                  disabled={safeIndex === draft.questions.length - 1}
                  onClick={() => moveQuestion(safeIndex, 1)}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-800 bg-slate-950/60 text-slate-300 transition-colors hover:border-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-100 disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Soruyu çoğalt"
                  disabled={draft.questions.length >= 50}
                  onClick={() => duplicateQuestion(safeIndex)}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-slate-800 bg-slate-950/60 px-2.5 text-xs font-semibold text-slate-300 transition-colors hover:border-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-100 disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Çoğalt
                </button>
                <button
                  type="button"
                  aria-label="Soruyu sil"
                  disabled={draft.questions.length <= 1}
                  onClick={() => removeQuestion(safeIndex)}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-800 bg-slate-950/60 text-slate-400 transition-colors hover:border-hsd-bright/60 hover:text-hsd-bright focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hsd-bright disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Soru Metni */}
            <div className="mt-5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="question-text-input"
                  className="text-sm font-semibold text-slate-200"
                >
                  Soru metni
                </label>
                <span className="text-xs tabular-nums text-slate-400">
                  {activeQuestion.text.length}/500
                </span>
              </div>
              <textarea
                id="question-text-input"
                rows={3}
                maxLength={500}
                value={activeQuestion.text}
                onChange={(e) =>
                  updateQuestion((q) => ({ ...q, text: e.target.value }))
                }
                placeholder="Salondaki ekranda görünecek soruyu buraya yaz…"
                className="mt-1.5 w-full resize-y rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-lg font-bold text-slate-50 placeholder:font-normal placeholder:text-slate-500 focus:border-hsd-bright focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hsd-bright"
              />
            </div>

            {/* Süre ve Puan Ayarları */}
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-200">
                  <Clock className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  Süre
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Soru süresi">
                  {DURATION_PRESETS.map((sec) => {
                    const active = activeQuestion.durationSec === sec;
                    return (
                      <button
                        key={sec}
                        type="button"
                        aria-pressed={active}
                        onClick={() => updateQuestion((q) => ({ ...q, durationSec: sec }))}
                        className={`h-9 cursor-pointer rounded-lg border px-3 text-xs font-bold tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hsd-bright ${
                          active
                            ? 'border-hsd-bright bg-hsd text-white'
                            : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        {sec} sn
                      </button>
                    );
                  })}
                  {!DURATION_PRESETS.includes(
                    activeQuestion.durationSec as (typeof DURATION_PRESETS)[number],
                  ) && (
                    <button
                      type="button"
                      aria-pressed="true"
                      className="h-9 cursor-default rounded-lg border border-hsd-bright bg-hsd px-3 text-xs font-bold tabular-nums text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hsd-bright"
                    >
                      {activeQuestion.durationSec} sn (Özel)
                    </button>
                  )}
                </div>
              </div>

              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-200">
                  <Trophy className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  Puan
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Soru puanı">
                  {POINT_PRESETS.map((preset) => {
                    const active = activeQuestion.points === preset.value;
                    return (
                      <button
                        key={preset.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => updateQuestion((q) => ({ ...q, points: preset.value }))}
                        className={`h-9 cursor-pointer rounded-lg border px-3 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hsd-bright ${
                          active
                            ? 'border-hsd-bright bg-hsd text-white'
                            : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                  {!POINT_PRESETS.some((preset) => preset.value === activeQuestion.points) && (
                    <button
                      type="button"
                      aria-pressed="true"
                      className="h-9 cursor-default rounded-lg border border-hsd-bright bg-hsd px-3 text-xs font-bold tabular-nums text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hsd-bright"
                    >
                      {activeQuestion.points} puan (Özel)
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* 4 Şık Girişi + Doğru Cevap Seçimi */}
            <div className="mt-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-slate-200">Şıklar</p>
                <p className="text-xs text-slate-400">
                  Doğru cevabı sağdaki tik butonuyla işaretle.
                </p>
              </div>

              <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                {OPTION_IDS.map((id) => {
                  const isCorrect = activeQuestion.correctOptionId === id;
                  const accent = OPTION_ACCENT[id];
                  return (
                    <div
                      key={id}
                      className={`flex min-w-0 items-center gap-2.5 rounded-xl border-2 p-2.5 transition-colors sm:gap-3 sm:p-3 ${
                        isCorrect ? accent.ring : `bg-slate-950 ${accent.border}`
                      }`}
                    >
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-black ${accent.badge}`}
                      >
                        {id}
                      </span>

                      <input
                        type="text"
                        maxLength={200}
                        aria-label={`${id} şıkkı metni`}
                        value={activeQuestion.options[id]}
                        onChange={(e) =>
                          updateQuestion((q) => ({
                            ...q,
                            options: { ...q.options, [id]: e.target.value },
                          }))
                        }
                        placeholder={`${id} şıkkını yaz…`}
                        className="min-w-0 flex-1 rounded-md bg-transparent px-1 py-1 text-sm font-semibold text-slate-50 placeholder:font-normal placeholder:text-slate-500 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-100"
                      />

                      <button
                        type="button"
                        aria-label={`${id} şıkkını doğru cevap yap`}
                        aria-pressed={isCorrect}
                        onClick={() => updateQuestion((q) => ({ ...q, correctOptionId: id }))}
                        className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                          isCorrect
                            ? 'border-emerald-300 bg-emerald-500 text-slate-950'
                            : 'border-slate-600 bg-slate-900 text-slate-500 hover:border-slate-300 hover:text-slate-200'
                        }`}
                      >
                        <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
