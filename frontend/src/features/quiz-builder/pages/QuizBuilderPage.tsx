import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertTriangle, Tv } from 'lucide-react';
import hsdLogoWhite from '@/assets/logos/hsd-logo-white.png';
import { isAdminUnauthorizedError } from '@/services/api/adminAuth';
import { extractApiErrorMessage } from '@/services/api/httpClient';
import { quizApi } from '@/services/api/quizApi';
import type { QuizSummary } from '@/shared/contracts';
import {
  isOrganizerConfirmed,
  OrganizerGate,
  resetOrganizerConfirmation,
} from '@/shared/ui';
import { QuizListView } from '../components/QuizListView';
import { QuestionEditor } from '../components/QuestionEditor';
import {
  createEmptyQuizDraft,
  draftToCreateInput,
  quizToDraftWithMeta,
  validateQuizDraft,
  type QuizDraft,
} from '../types/builderTypes';

/**
 * [FE 1] Quiz & Soru Oluşturma / Yönetme Ekranı (/builder)
 */
export function QuizBuilderPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = location.state as { from?: string } | null;
  const listBackTo = locationState?.from === '/host' ? '/host' : '/';

  const [organizerConfirmed, setOrganizerConfirmed] = useState(() => isOrganizerConfirmed());
  const skipNextFetchRef = useRef(false);
  const [mode, setMode] = useState<'list' | 'editor'>('list');
  const [quizzes, setQuizzes] = useState<QuizSummary[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingQuizId, setLoadingQuizId] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [listErrorTitle, setListErrorTitle] = useState('Quiz listesi yüklenemedi');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [draft, setDraft] = useState<QuizDraft>(() => createEmptyQuizDraft());
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [savingAction, setSavingAction] = useState<'save' | 'launch' | null>(null);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [hasUnsupportedOptions, setHasUnsupportedOptions] = useState(false);
  const [unsupportedOptionWarning, setUnsupportedOptionWarning] = useState<string | null>(null);

  const handleUnauthorized = useCallback(() => {
    resetOrganizerConfirmation();
    setOrganizerConfirmed(false);
    setMode('list');
  }, []);

  const fetchQuizzes = useCallback(async () => {
    setLoadingList(true);
    setListError(null);
    try {
      const data = await quizApi.list();
      setQuizzes(data);
    } catch (err) {
      if (isAdminUnauthorizedError(err)) {
        handleUnauthorized();
        return;
      }
      setListErrorTitle('Quiz listesi yüklenemedi');
      setListError(extractApiErrorMessage(err, 'Quiz listesi alınırken bir hata oluştu.'));
    } finally {
      setLoadingList(false);
    }
  }, [handleUnauthorized]);

  useEffect(() => {
    if (!organizerConfirmed) return;
    if (skipNextFetchRef.current) {
      skipNextFetchRef.current = false;
      return;
    }
    void fetchQuizzes();
  }, [fetchQuizzes, organizerConfirmed]);

  const handleCreateNew = () => {
    setDraft(createEmptyQuizDraft());
    setSelectedIndex(0);
    setEditorError(null);
    setHasUnsupportedOptions(false);
    setUnsupportedOptionWarning(null);
    setMode('editor');
  };

  const handleEdit = async (quizId: string) => {
    if (loadingQuizId !== null || deletingId !== null) return;
    setListError(null);
    setLoadingQuizId(quizId);
    try {
      const fullQuiz = await quizApi.getById(quizId);
      const loaded = quizToDraftWithMeta(fullQuiz);
      setDraft(loaded.draft);
      setHasUnsupportedOptions(loaded.hasUnsupportedOptions);
      setUnsupportedOptionWarning(loaded.unsupportedOptionWarning ?? null);
      setSelectedIndex(0);
      setEditorError(null);
      setMode('editor');
    } catch (err) {
      if (isAdminUnauthorizedError(err)) {
        handleUnauthorized();
        return;
      }
      setListErrorTitle('Quiz açılamadı');
      setListError(extractApiErrorMessage(err, 'Quiz detayları yüklenemedi.'));
    } finally {
      setLoadingQuizId(null);
    }
  };

  const handleDelete = async (quizId: string) => {
    if (loadingQuizId !== null || deletingId !== null) return;
    setDeletingId(quizId);
    setListError(null);
    try {
      await quizApi.remove(quizId);
      setQuizzes((prev) => prev.filter((q) => q.id !== quizId));
    } catch (err) {
      if (isAdminUnauthorizedError(err)) {
        handleUnauthorized();
        return;
      }
      setListErrorTitle('Quiz silinemedi');
      setListError(extractApiErrorMessage(err, 'Quiz silinemedi.'));
    } finally {
      setDeletingId(null);
    }
  };

  const handleSave = async (launchAfterSave: boolean) => {
    if (savingAction !== null) return;
    if (hasUnsupportedOptions) {
      setEditorError(
        unsupportedOptionWarning ??
          'Bu quiz 4 şıklı A-D yapısının dışında şıklar içeriyor. Veri kaybını önlemek için üzerine kaydetme engellendi.',
      );
      return;
    }

    const validationError = validateQuizDraft(draft);
    if (validationError) {
      setEditorError(validationError);
      return;
    }

    setSavingAction(launchAfterSave ? 'launch' : 'save');
    setEditorError(null);
    let savedId: string;
    try {
      const payload = draftToCreateInput(draft);
      const saved = draft.id
        ? await quizApi.update(draft.id, payload)
        : await quizApi.create(payload);
      savedId = saved.id;
    } catch (err) {
      if (isAdminUnauthorizedError(err)) {
        handleUnauthorized();
        return;
      }
      setEditorError(extractApiErrorMessage(err, 'Quiz kaydedilemedi. Lütfen tekrar dene.'));
      return;
    } finally {
      setSavingAction(null);
    }

    if (launchAfterSave) {
      navigate(`/host?quizId=${encodeURIComponent(savedId)}`);
      return;
    }

    setMode('list');
    await fetchQuizzes();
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

          {organizerConfirmed && (
            <Link
              to="/host"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-100"
            >
              <Tv className="h-3.5 w-3.5 text-hsd-bright" aria-hidden="true" />
              Host Ekranı
            </Link>
          )}
        </div>
      </header>

      <main className="px-4 py-6 sm:px-5 sm:py-10">
        {!organizerConfirmed ? (
          <OrganizerGate
            areaName="Quiz Builder"
            onConfirm={(prefetched) => {
              if (prefetched) {
                skipNextFetchRef.current = true;
                setQuizzes(prefetched);
                setLoadingList(false);
                setListError(null);
              }
              setOrganizerConfirmed(true);
            }}
          />
        ) : mode === 'list' ? (
          <QuizListView
            quizzes={quizzes}
            loading={loadingList}
            loadingQuizId={loadingQuizId}
            error={listError}
            errorTitle={listErrorTitle}
            deletingId={deletingId}
            backTo={listBackTo}
            onRefresh={() => void fetchQuizzes()}
            onCreateNew={handleCreateNew}
            onEdit={(id) => void handleEdit(id)}
            onHost={(id) => navigate(`/host?quizId=${encodeURIComponent(id)}`)}
            onDelete={handleDelete}
          />
        ) : (
          <>
            {hasUnsupportedOptions && (
              <div
                role="status"
                className="mx-auto mb-5 flex w-full max-w-6xl flex-wrap items-start justify-between gap-3 rounded-xl border border-amber-500/45 bg-amber-950/30 p-4"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <AlertTriangle
                    className="mt-0.5 h-5 w-5 shrink-0 text-amber-400"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-amber-200">
                      Salt okunur uyarı: Desteklenmeyen şık yapısı
                    </p>
                    <p className="mt-1 text-sm text-slate-200 [overflow-wrap:anywhere]">
                      {unsupportedOptionWarning}
                    </p>
                  </div>
                </div>
                {draft.id && (
                  <button
                    type="button"
                    onClick={() =>
                      navigate(`/host?quizId=${encodeURIComponent(draft.id!)}`)
                    }
                    className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 text-xs font-bold text-amber-200 transition-colors hover:bg-amber-500/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
                  >
                    <Tv className="h-3.5 w-3.5" aria-hidden="true" />
                    Değiştirmeden Başlat
                  </button>
                )}
              </div>
            )}

            <QuestionEditor
              draft={draft}
              selectedIndex={selectedIndex}
              saving={savingAction !== null}
              savingAction={savingAction}
              error={editorError}
              onChangeDraft={setDraft}
              onSelectIndex={setSelectedIndex}
              onBack={() => {
                setEditorError(null);
                setHasUnsupportedOptions(false);
                setUnsupportedOptionWarning(null);
                setMode('list');
              }}
              onSave={(launch) => void handleSave(launch)}
            />
          </>
        )}
      </main>
    </div>
  );
}
