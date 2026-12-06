import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle, PenSquare, RotateCcw, X } from 'lucide-react';
import hsdLogoWhite from '@/assets/logos/hsd-logo-white.png';
import { OrganizerGate, isOrganizerConfirmed, resetOrganizerConfirmation } from '@/shared/ui';
import { resetHostedGame } from '../services/hostSocket';
import { useHostStore } from '../store/useHostStore';
import { HostSetupScreen } from '../components/HostSetupScreen';
import { HostLobbyScreen } from '../components/HostLobbyScreen';
import { HostQuestionScreen } from '../components/HostQuestionScreen';
import { HostResultScreen } from '../components/HostResultScreen';
import { HostPodiumScreen } from '../components/HostPodiumScreen';

export interface HostWorkspaceProps {
  initialQuizId: string | null;
  onUnauthorized: () => void;
  onOpenBuilder?: () => void;
  backTo?: string;
}

export function HostWorkspace({
  initialQuizId,
  onUnauthorized,
  onOpenBuilder,
  backTo = '/',
}: HostWorkspaceProps) {
  const phase = useHostStore((state) => state.phase);
  const error = useHostStore((state) => state.error);
  const setError = useHostStore((state) => state.setError);
  const questionIndex = useHostStore((state) => state.currentQuestion?.questionIndex);

  return (
    <>
      {error && (
        <div
          role="alert"
          className="mx-auto mb-6 flex max-w-5xl flex-wrap items-center justify-between gap-3 rounded-xl border border-hsd-bright/60 bg-hsd-deep/30 p-4"
        >
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-hsd-bright" aria-hidden="true" />
            <p className="min-w-0 flex-1 text-sm font-semibold text-slate-50 [overflow-wrap:anywhere]">
              {error}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {phase !== 'IDLE' && (
              <button
                type="button"
                onClick={resetHostedGame}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-hsd-bright/50 bg-hsd/25 px-3 text-xs font-bold text-white transition-colors hover:bg-hsd/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Odayı Kapat
              </button>
            )}
            <button
              type="button"
              aria-label="Hata mesajını kapat"
              onClick={() => setError(null)}
              className="shrink-0 cursor-pointer rounded-md p-1 text-slate-300 hover:bg-black/20 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {phase === 'IDLE' && (
        <HostSetupScreen
          initialQuizId={initialQuizId}
          onUnauthorized={onUnauthorized}
          onOpenBuilder={onOpenBuilder}
          backTo={backTo}
        />
      )}
      {phase === 'LOBBY' && <HostLobbyScreen />}
      {phase === 'QUESTION_ACTIVE' && <HostQuestionScreen key={questionIndex} />}
      {(phase === 'QUESTION_RESULT' || phase === 'LEADERBOARD') && <HostResultScreen />}
      {phase === 'GAME_OVER' && <HostPodiumScreen onReturnToBuilder={onOpenBuilder} />}
    </>
  );
}

/**
 * [FE 1] Host Oyun Ekranı (/host)
 * Akış: IDLE (Quiz seçimi) -> LOBBY -> QUESTION_ACTIVE -> QUESTION_RESULT -> GAME_OVER
 */
export function HostGamePage() {
  const [searchParams] = useSearchParams();
  const initialQuizId = searchParams.get('quizId');

  const phase = useHostStore((state) => state.phase);
  const pin = useHostStore((state) => state.pin);
  const prevQuizIdRef = useRef<string | null>(initialQuizId);
  const [organizerConfirmed, setOrganizerConfirmed] = useState(() => isOrganizerConfirmed());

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

  useEffect(() => {
    if (
      initialQuizId &&
      initialQuizId !== prevQuizIdRef.current &&
      useHostStore.getState().phase === 'GAME_OVER'
    ) {
      resetHostedGame();
    }
    prevQuizIdRef.current = initialQuizId;
  }, [initialQuizId]);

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

            {organizerConfirmed && phase === 'IDLE' && (
              <Link
                to="/builder"
                state={{ from: '/host' }}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hsd-bright"
              >
                <PenSquare className="h-3.5 w-3.5 text-hsd-bright" aria-hidden="true" />
                Quizleri Düzenle
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="px-4 py-8 sm:px-5 sm:py-10">
        {!organizerConfirmed ? (
          <OrganizerGate
            areaName="Host"
            onConfirm={() => {
              setOrganizerConfirmed(true);
            }}
          />
        ) : (
          <HostWorkspace
            initialQuizId={initialQuizId}
            onUnauthorized={() => {
              resetOrganizerConfirmation();
              setOrganizerConfirmed(false);
            }}
          />
        )}
      </main>
    </div>
  );
}
