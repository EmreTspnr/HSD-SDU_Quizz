import { useEffect, useRef } from 'react';
import { DoorClosed } from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import { leaveGame } from '../services/playerSocket';

const REASON_TEXT = {
  HOST_LEFT: 'Host 2 dakika içinde geri dönmediği için oda kapatıldı.',
  INACTIVE: 'Oda uzun süre hareketsiz kaldığı için kapatıldı.',
} as const;

/** room:closed: oyun bitmeden oda kapandı. Kayıtlı oturum socket katmanında silinir. */
export function ClosedScreen() {
  const reason = usePlayerStore((state) => state.closedReason);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  if (!reason) return null;

  return (
    <section aria-labelledby="closed-heading">
      <h1
        id="closed-heading"
        ref={headingRef}
        tabIndex={-1}
        className="text-[2.5rem] font-black leading-none tracking-[-0.03em] text-slate-50 outline-none"
      >
        Oyun sona erdi
      </h1>

      <div className="mt-7 flex items-start gap-4 rounded-2xl bg-slate-800 px-5 py-6">
        <DoorClosed className="mt-0.5 h-7 w-7 shrink-0 text-slate-300" aria-hidden="true" />
        <p className="text-lg font-semibold text-slate-50">{REASON_TEXT[reason]}</p>
      </div>

      <button
        type="button"
        onClick={leaveGame}
        className="mt-10 flex h-14 w-full cursor-pointer items-center justify-center rounded-xl bg-hsd text-lg font-bold text-white transition-colors duration-150 hover:bg-hsd-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-slate-100"
      >
        Yeni oyuna katıl
      </button>
    </section>
  );
}
