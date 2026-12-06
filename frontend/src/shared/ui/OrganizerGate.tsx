import { Link } from 'react-router-dom';
import { ShieldAlert, Smartphone } from 'lucide-react';
import { BackButton } from './BackButton';

const ORGANIZER_CONFIRMED_KEY = 'hsd-quizz:organizer-confirmed';
let inMemoryOrganizerConfirmed = false;

export function isOrganizerConfirmed(): boolean {
  if (inMemoryOrganizerConfirmed) {
    return true;
  }
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      const confirmed =
        window.sessionStorage.getItem(ORGANIZER_CONFIRMED_KEY) === 'true';
      if (confirmed) {
        inMemoryOrganizerConfirmed = true;
      }
      return confirmed;
    }
  } catch {
    return inMemoryOrganizerConfirmed;
  }
  return inMemoryOrganizerConfirmed;
}

export function confirmOrganizerAccess(): void {
  inMemoryOrganizerConfirmed = true;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(ORGANIZER_CONFIRMED_KEY, 'true');
    }
  } catch {
    // Fallback already recorded in memory
  }
}

export function resetOrganizerConfirmation(): void {
  inMemoryOrganizerConfirmed = false;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.removeItem(ORGANIZER_CONFIRMED_KEY);
    }
  } catch {
    // Fallback already cleared in memory
  }
}

export interface OrganizerGateProps {
  areaName: 'Host' | 'Quiz Builder';
  onConfirm: () => void;
}

export function OrganizerGate({ areaName, onConfirm }: OrganizerGateProps) {
  const handleConfirm = () => {
    confirmOrganizerAccess();
    onConfirm();
  };

  return (
    <section
      aria-labelledby="organizer-gate-heading"
      className="mx-auto w-full max-w-xl"
    >
      <div className="mb-5">
        <BackButton to="/" />
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 sm:p-8">
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-hsd/15 text-hsd-bright">
          <ShieldAlert className="h-5 w-5" aria-hidden="true" />
        </span>

        <h1
          id="organizer-gate-heading"
          className="mt-5 text-2xl font-black tracking-[-0.03em] text-slate-50 sm:text-3xl"
        >
          Yönetici Ekranına Geçiyorsun
        </h1>

        <p className="mt-3 max-w-[65ch] text-base leading-relaxed text-slate-300">
          {areaName} alanı, etkinlikte odaları ve soruları yöneten kulüp yöneticileri
          içindir. Yarışmaya katılmak isteyen bir katılımcıysan oyuncu ekranına
          geçebilirsin.
        </p>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Link
            to="/play"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-hsd px-5 text-sm font-bold text-white transition-colors hover:bg-hsd-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hsd-bright sm:h-12"
          >
            <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Oyuncu Ekranına Git</span>
          </Link>

          <button
            type="button"
            onClick={handleConfirm}
            className="inline-flex h-11 cursor-pointer items-center justify-center rounded-xl border border-slate-700 bg-slate-900 px-5 text-sm font-semibold text-slate-100 transition-colors hover:border-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hsd-bright sm:h-12"
          >
            Yöneticiyim, Devam Et
          </button>
        </div>
      </div>
    </section>
  );
}
