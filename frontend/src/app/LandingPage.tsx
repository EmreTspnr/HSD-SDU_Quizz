import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Shield, Smartphone } from 'lucide-react';
import hsdLogoWhite from '@/assets/logos/hsd-logo-white.png';
import { USE_MOCK } from '@/services/api/httpClient';
import { quizApi } from '@/services/api/quizApi';

type ServerHealthState = 'mock' | 'checking' | 'ready' | 'unavailable';

export function LandingPage() {
  const [serverHealth, setServerHealth] = useState<ServerHealthState>(
    USE_MOCK ? 'mock' : 'checking',
  );

  useEffect(() => {
    if (USE_MOCK) {
      setServerHealth('mock');
      return;
    }

    let cancelled = false;
    setServerHealth('checking');

    quizApi
      .health()
      .then((res) => {
        if (!cancelled) {
          setServerHealth(res.status === 'ok' ? 'ready' : 'unavailable');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setServerHealth('unavailable');
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const healthMeta = {
    ready: {
      label: 'Sunucu hazır',
      dot: 'bg-emerald-400',
      pill: 'border-emerald-500/30 bg-emerald-950/40 text-emerald-200',
    },
    unavailable: {
      label: 'Sunucuya ulaşılamıyor',
      dot: 'bg-amber-400',
      pill: 'border-amber-500/35 bg-amber-950/40 text-amber-200',
    },
    mock: {
      label: 'Mock mod',
      dot: 'bg-sky-400',
      pill: 'border-sky-500/30 bg-sky-950/40 text-sky-200',
    },
    checking: {
      label: 'Sunucu kontrol ediliyor',
      dot: 'bg-slate-400 motion-safe:animate-pulse',
      pill: 'border-slate-700 bg-slate-900 text-slate-300',
    },
  }[serverHealth];

  return (
    <div className="flex min-h-dvh flex-col justify-between bg-slate-950 px-5 py-5 text-slate-100 caret-hsd-bright selection:bg-hsd/60 selection:text-white sm:px-8 sm:py-6">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-start">
        <Link
          to="/admin"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-800/90 bg-slate-900/70 px-3 text-xs font-semibold text-slate-300 transition-colors hover:border-slate-600 hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hsd-bright"
        >
          <Shield className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Yönetici</span>
        </Link>
      </div>

      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center py-8 sm:py-12">
        <header>
          <img
            src={hsdLogoWhite}
            alt="HSD - Huawei Student Developers"
            width={1024}
            height={296}
            className="h-10 w-auto shrink-0 sm:h-12"
          />

          <h1 className="mt-6 text-4xl font-black tracking-[-0.03em] text-slate-50 sm:text-5xl">
            HSD-SDU Quizz
          </h1>

          <p className="mt-3 max-w-[65ch] text-base leading-relaxed text-slate-300 sm:text-lg">
            Huawei Student Developers Süleyman Demirel Üniversitesi etkinlikleri için
            canlı bilgi yarışması. Salondaki PIN ile saniyeler içinde katıl.
          </p>
        </header>

        <section aria-label="Oyuncu girişi" className="mt-8">
          <Link
            to="/play"
            className="group flex flex-col justify-between rounded-2xl bg-hsd p-6 text-white shadow-[0_22px_50px_-18px_rgb(199_0_11/0.6)] transition-colors hover:bg-hsd-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-hsd-bright sm:p-8"
          >
            <div>
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-black/20 text-white">
                <Smartphone className="h-6 w-6" aria-hidden="true" />
              </span>

              <h2 className="mt-6 text-2xl font-black tracking-[-0.02em] text-white sm:text-3xl">
                Oyuncu
              </h2>

              <p className="mt-2 max-w-md text-base leading-relaxed text-white/90">
                PIN ile yarışmaya katıl. Takma adını belirle, soruları telefonundan canlı
                yanıtla ve puan tablosunda yerini al.
              </p>
            </div>

            <div className="mt-8 flex items-center justify-between border-t border-white/20 pt-5 text-base font-extrabold text-white">
              <span>Yarışmaya Katıl</span>
              <ArrowRight
                className="h-5 w-5 transition-transform duration-150 group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
                aria-hidden="true"
              />
            </div>
          </Link>
        </section>
      </main>

      <footer className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-5 text-sm text-slate-400">
        <p>Huawei Student Developers Süleyman Demirel Üniversitesi</p>
        <div className="flex flex-wrap items-center gap-3">
          <span
            role="status"
            aria-live="polite"
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${healthMeta.pill}`}
          >
            <span className={`h-2 w-2 rounded-full ${healthMeta.dot}`} aria-hidden="true" />
            {healthMeta.label}
          </span>
          <p>Canlı Çok Oyunculu Bilgi Yarışması</p>
        </div>
      </footer>
    </div>
  );
}
