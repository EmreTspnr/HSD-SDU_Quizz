import { Loader2 } from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import { continueInThisTab, leaveGame } from '../services/playerSocket';

/**
 * Sayfa kayıtlı bir oturumla açıldı, player:rejoined bekleniyor.
 * Giriş formu bu sırada gösterilmez; yoksa oyuncu bir an "oyundan atıldım" sanır.
 */
export function ReconnectingScreen() {
  const replaced = usePlayerStore((state) => state.connection === 'replaced');

  return (
    <section aria-labelledby="reconnect-heading">
      <h1
        id="reconnect-heading"
        className="text-[2.5rem] font-black leading-none tracking-[-0.03em] text-slate-50"
      >
        {replaced ? 'Oyun başka bir sekmede açık' : 'Yeniden bağlanılıyor…'}
      </h1>

      {replaced ? (
        <>
          <p className="mt-3 text-base text-slate-300">
            Aynı oyuncuyla tek bir yerden oynayabilirsin. Burada devam edersen diğer sekme
            oyundan çıkar.
          </p>
          <button
            type="button"
            onClick={continueInThisTab}
            className="mt-8 flex h-14 w-full cursor-pointer items-center justify-center rounded-xl bg-hsd text-lg font-bold text-white transition-colors duration-150 hover:bg-hsd-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-slate-100"
          >
            Burada devam et
          </button>
        </>
      ) : (
        <p className="mt-4 flex items-center gap-3 text-base text-slate-300" role="status">
          <Loader2
            className="h-5 w-5 shrink-0 text-slate-300 motion-safe:animate-spin"
            aria-hidden="true"
          />
          Kaldığın oyuna geri dönüyorsun.
        </p>
      )}

      <button
        type="button"
        onClick={leaveGame}
        className="mt-10 cursor-pointer text-base font-semibold text-slate-300 underline decoration-slate-600 underline-offset-4 transition-colors duration-150 hover:text-slate-50 hover:decoration-slate-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-slate-100"
      >
        Bu oyundan çık, yeni oyuna katıl
      </button>
    </section>
  );
}
