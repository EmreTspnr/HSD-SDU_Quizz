import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AxiosError } from 'axios';
import { Tv } from 'lucide-react';
import hsdLogoWhite from '@/assets/logos/hsd-logo-white.png';
import { quizApi } from '@/services/api/quizApi';
import type { QuizSummary } from '@/shared/contracts';
import { QuizListView } from '../components/QuizListView';
import { QuestionEditor } from '../components/QuestionEditor';
import {
  createEmptyQuizDraft,
  draftToCreateInput,
  quizToDraft,
  validateQuizDraft,
  type QuizDraft,
} from '../types/builderTypes';

function extractApiError(err: unknown, fallback: string): string {
  if (err instanceof AxiosError) {
    const data = err.response?.data as { detail?: unknown } | undefined;
    if (typeof data?.detail === 'string' && data.detail.trim()) return data.detail;
    if (!err.response) {
      return 'Backend sunucusuna ulaşılamadı. Sunucunun çalıştığından ve VITE_API_URL ayarından emin ol.';
    }
  }
  return fallback;
}

/**
 * [FE 1] Quiz & Soru Oluşturma / Yönetme Ekranı (/builder)
 */
export function QuizBuilderPage() {
  const navigate = useNavigate();

  const [mode, setMode] = useState<'list' | 'editor'>('list');
  const [quizzes, setQuizzes] = useState<QuizSummary[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [draft, setDraft] = useState<QuizDraft>(() => createEmptyQuizDraft());
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const [editorError, setEditorError] = useState<string | null>(null);

  const fetchQuizzes = useCallback(async () => {
    setLoadingList(true);
    setListError(null);
    try {
      const data = await quizApi.list();
      setQuizzes(data);
    } catch (err) {
      setListError(extractApiError(err, 'Quiz listesi alınırken bir hata oluştu.'));
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    void fetchQuizzes();
  }, [fetchQuizzes]);

  const handleCreateNew = () => {
    setDraft(createEmptyQuizDraft());
    setSelectedIndex(0);
    setEditorError(null);
    setMode('editor');
  };

  const handleEdit = async (quizId: string) => {
    setListError(null);
    setLoadingList(true);
    try {
      const fullQuiz = await quizApi.getById(quizId);
      setDraft(quizToDraft(fullQuiz));
      setSelectedIndex(0);
      setEditorError(null);
      setMode('editor');
    } catch (err) {
      setListError(extractApiError(err, 'Quiz detayları yüklenemedi.'));
    } finally {
      setLoadingList(false);
    }
  };

  const handleDelete = async (quizId: string) => {
    setDeletingId(quizId);
    setListError(null);
    try {
      await quizApi.remove(quizId);
      setQuizzes((prev) => prev.filter((q) => q.id !== quizId));
    } catch (err) {
      setListError(extractApiError(err, 'Quiz silinemedi.'));
    } finally {
      setDeletingId(null);
    }
  };

  const handleSave = async (launchAfterSave: boolean) => {
    const validationError = validateQuizDraft(draft);
    if (validationError) {
      setEditorError(validationError);
      return;
    }

    setSaving(true);
    setEditorError(null);
    try {
      const payload = draftToCreateInput(draft);
      const saved = draft.id
        ? await quizApi.update(draft.id, payload)
        : await quizApi.create(payload);

      if (launchAfterSave) {
        navigate(`/host?quizId=${encodeURIComponent(saved.id)}`);
        return;
      }

      await fetchQuizzes();
      setMode('list');
    } catch (err) {
      setEditorError(extractApiError(err, 'Quiz kaydedilemedi. Lütfen tekrar dene.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-dvh bg-slate-950 text-slate-100 caret-hsd-bright selection:bg-hsd/60 selection:text-white">
      <header className="border-b border-slate-800/80 bg-slate-950/90">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Link
            to="/"
            className="flex items-center gap-3 text-base font-bold text-slate-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-slate-100"
          >
            <img
              src={hsdLogoWhite}
              alt="HSD - Huawei Student Developers"
              width={1024}
              height={296}
              className="h-7 w-auto shrink-0 sm:h-8"
            />
            <span className="h-5 w-px bg-slate-700" aria-hidden="true" />
            <span className="tracking-tight text-slate-100">Quizz</span>
          </Link>

          <Link
            to="/host"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-600"
          >
            <Tv className="h-3.5 w-3.5 text-hsd-bright" aria-hidden="true" />
            Host Ekranı
          </Link>
        </div>
      </header>

      <main className="px-5 py-8 sm:py-10">
        {mode === 'list' ? (
          <QuizListView
            quizzes={quizzes}
            loading={loadingList}
            error={listError}
            deletingId={deletingId}
            onRefresh={() => void fetchQuizzes()}
            onCreateNew={handleCreateNew}
            onEdit={(id) => void handleEdit(id)}
            onHost={(id) => navigate(`/host?quizId=${encodeURIComponent(id)}`)}
            onDelete={(id) => void handleDelete(id)}
          />
        ) : (
          <QuestionEditor
            draft={draft}
            selectedIndex={selectedIndex}
            saving={saving}
            error={editorError}
            onChangeDraft={setDraft}
            onSelectIndex={setSelectedIndex}
            onBack={() => {
              setEditorError(null);
              setMode('list');
            }}
            onSave={(launch) => void handleSave(launch)}
          />
        )}
      </main>
    </div>
  );
}
