import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { Lock, PenSquare, Tv } from 'lucide-react';
import hsdLogoWhite from '@/assets/logos/hsd-logo-white.png';
import { HostWorkspace } from '@/features/host-game/pages/HostGamePage';
import { resetHostedGame } from '@/features/host-game/services/hostSocket';
import { useHostStore } from '@/features/host-game/store/useHostStore';
import { QuizBuilderWorkspace } from '@/features/quiz-builder/pages/QuizBuilderPage';
import {
  OrganizerGate,
  isOrganizerConfirmed,
  resetOrganizerConfirmation,
} from '@/shared/ui';

type AdminTab = 'host' | 'builder';

export function AdminPage() {
  const [organizerConfirmed, setOrganizerConfirmed] = useState(() => isOrganizerConfirmed());
  const [activeTab, setActiveTab] = useState<AdminTab>('host');
  const [selectedHostQuizId, setSelectedHostQuizId] = useState<string | null>(null);

  const phase = useHostStore((state) => state.phase);
  const pin = useHostStore((state) => state.pin);

  const hostTabRef = useRef<HTMLButtonElement>(null);
  const builderTabRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (useHostStore.getState().phase === 'GAME_OVER') {
      resetHostedGame();
    }

    return () => {
      const state = useHostStore.getState();
      if (state.phase === 'IDLE' && state.error) {
        state.setError(null);
      }
    };
  }, []);

  const handleUnauthorized = useCallback(() => {
    resetOrganizerConfirmation();
    setOrganizerConfirmed(false);
  }, []);

  const handleLock = () => {
    resetHostedGame();
    resetOrganizerConfirmation();
    setOrganizerConfirmed(false);
    setSelectedHostQuizId(null);
    setActiveTab('host');
  };

  const handleLaunchHost = useCallback((quizId: string) => {
    if (useHostStore.getState().phase === 'GAME_OVER') {
      resetHostedGame();
    }
    setSelectedHostQuizId(quizId);
    setActiveTab('host');
  }, []);

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, current: AdminTab) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const next: AdminTab = current === 'host' ? 'builder' : 'host';
      setActiveTab(next);
      if (next === 'host') {
        hostTabRef.current?.focus();
      } else {
        builderTabRef.current?.focus();
      }
    }
  };

  return (
    <div className="min-h-dvh bg-slate-950 text-slate-100 caret-hsd-bright selection:bg-hsd/60 selection:text-white">
      <header className="border-b border-slate-800/80 bg-slate-950/90">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:gap-4 sm:px-5">
          <Link
            to="/"
            className="flex shrink-0 items-center gap-2.5 text-base font-bold text-slate-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-slate-100 sm:gap-3"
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

          <div className="flex items-center gap-3">
            {organizerConfirmed && pin && phase !== 'IDLE' && (
              <span className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1 text-sm font-black tracking-wider tabular-nums text-slate-100">
                PIN: {pin}
              </span>
            )}

            {organizerConfirmed && (
              <button
                type="button"
                onClick={handleLock}
                className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-600 hover:text-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hsd-bright"
              >
                <Lock className="h-3.5 w-3.5 text-hsd-bright" aria-hidden="true" />
                <span>Kilitle</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="px-4 py-6 sm:px-5 sm:py-10">
        {!organizerConfirmed ? (
          <OrganizerGate
            areaName="Yönetici Paneli"
            onConfirm={() => {
              setOrganizerConfirmed(true);
            }}
          />
        ) : (
          <div className="mx-auto w-full max-w-5xl">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div
                role="tablist"
                aria-label="Yönetici modülleri"
                className="inline-flex rounded-xl border border-slate-800 bg-slate-900 p-1"
              >
                <button
                  ref={hostTabRef}
                  id="admin-tab-host"
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'host'}
                  aria-controls="admin-panel-host"
                  tabIndex={activeTab === 'host' ? 0 : -1}
                  onClick={() => setActiveTab('host')}
                  onKeyDown={(event) => handleTabKeyDown(event, 'host')}
                  className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg px-4 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hsd-bright ${
                    activeTab === 'host'
                      ? 'bg-hsd text-white shadow-sm'
                      : 'text-slate-300 hover:text-slate-100'
                  }`}
                >
                  <Tv className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Host</span>
                </button>

                <button
                  ref={builderTabRef}
                  id="admin-tab-builder"
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'builder'}
                  aria-controls="admin-panel-builder"
                  tabIndex={activeTab === 'builder' ? 0 : -1}
                  onClick={() => setActiveTab('builder')}
                  onKeyDown={(event) => handleTabKeyDown(event, 'builder')}
                  className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg px-4 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hsd-bright ${
                    activeTab === 'builder'
                      ? 'bg-hsd text-white shadow-sm'
                      : 'text-slate-300 hover:text-slate-100'
                  }`}
                >
                  <PenSquare className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Quiz Builder</span>
                </button>
              </div>
            </div>

            {activeTab === 'host' ? (
              <div
                id="admin-panel-host"
                role="tabpanel"
                aria-labelledby="admin-tab-host"
              >
                <HostWorkspace
                  initialQuizId={selectedHostQuizId}
                  onUnauthorized={handleUnauthorized}
                  onOpenBuilder={() => setActiveTab('builder')}
                  backTo="/"
                />
              </div>
            ) : (
              <div
                id="admin-panel-builder"
                role="tabpanel"
                aria-labelledby="admin-tab-builder"
              >
                <QuizBuilderWorkspace
                  backTo="/"
                  onUnauthorized={handleUnauthorized}
                  onLaunchHost={handleLaunchHost}
                />
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
