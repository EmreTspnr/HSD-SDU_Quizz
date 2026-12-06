import { Loader2, MonitorOff, MonitorSmartphone } from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import { continueInThisTab } from '../services/playerSocket';

/**
 * Oyun sırasında bağlantı sorunlarını o anki ekranın üstünde gösterir; ekran değişmez.
 * - Oyuncunun kendi bağlantısı (öncelikli): sarı, dönen ikon, şıklar kilitlenir.
 * - Host'un bağlantısı: gri, sabit ikon, şıklar açık kalır (soru süresi sunucuda işler).
 */
export function ConnectionBanner() {
  const connection = usePlayerStore((state) => state.connection);
  const hostConnected = usePlayerStore((state) => state.hostConnected);
  const phase = usePlayerStore((state) => state.phase);

  if (connection === 'online') {
    // Oyun bittikten sonra host'un çıkması normal; backend bu durumda odayı kapatmaz
    if (hostConnected || phase === 'IDLE' || phase === 'GAME_OVER') return null;
    return <HostDisconnectedBanner canAnswer={phase === 'QUESTION_ACTIVE'} />;
  }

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

function HostDisconnectedBanner({ canAnswer }: { canAnswer: boolean }) {
  return (
    <div
      role="status"
      className="sticky top-3 z-10 mt-6 flex items-start gap-3 rounded-xl border border-dashed border-slate-500 bg-slate-900 px-4 py-3 shadow-lg shadow-slate-950/60"
    >
      <MonitorOff className="mt-0.5 h-5 w-5 shrink-0 text-slate-300" aria-hidden="true" />
      <div className="min-w-0">
        <p className="text-base font-semibold text-slate-50">
          Host'un bağlantısı koptu, bekleniyor…
        </p>
        <p className="text-sm text-slate-300">
          {canAnswer
            ? 'Bu soruyu cevaplamaya devam edebilirsin. Host dönünce oyun sürecek.'
            : 'Host dönünce oyun kaldığı yerden devam edecek.'}
        </p>
      </div>
    </div>
  );
}
