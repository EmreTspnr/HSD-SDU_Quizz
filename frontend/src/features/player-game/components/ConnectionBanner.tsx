import { Loader2, MonitorSmartphone } from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import { continueInThisTab } from '../services/playerSocket';

/**
 * Oyun sırasında bağlantı koptuğunda o anki ekranın üstünde durur.
 * Ekran değişmez: oyuncu nerede kaldığını görmeye devam eder, sadece şıklar kilitlenir.
 */
export function ConnectionBanner() {
  const connection = usePlayerStore((state) => state.connection);

  if (connection === 'online') return null;

  if (connection === 'replaced') {
    return (
      <div
        role="alert"
        className="sticky top-3 z-10 mt-6 flex items-start gap-3 rounded-xl border border-slate-600 bg-slate-900 p-4 shadow-lg shadow-slate-950/60"
      >
        <MonitorSmartphone className="mt-0.5 h-5 w-5 shrink-0 text-slate-300" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-base font-semibold text-slate-50">Oyun başka bir sekmede açıldı</p>
          <p className="mt-1 text-sm text-slate-300">
            Aynı oyuncuyla tek bir yerden oynayabilirsin.
          </p>
          <button
            type="button"
            onClick={continueInThisTab}
            className="mt-3 h-11 cursor-pointer rounded-lg bg-slate-100 px-4 text-base font-bold text-slate-950 transition-colors duration-150 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-100"
          >
            Burada devam et
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      className="sticky top-3 z-10 mt-6 flex items-center gap-3 rounded-xl border border-amber-400/50 bg-slate-900 px-4 py-3 shadow-lg shadow-slate-950/60"
    >
      <Loader2
        className="h-5 w-5 shrink-0 text-amber-300 motion-safe:animate-spin"
        aria-hidden="true"
      />
      <div className="min-w-0">
        <p className="text-base font-semibold text-slate-50">Yeniden bağlanılıyor…</p>
        <p className="text-sm text-slate-300">Kaldığın yerden devam edeceksin.</p>
      </div>
    </div>
  );
}
