import { Link } from 'react-router-dom';
import { ArrowRight, PenSquare, Smartphone, Tv } from 'lucide-react';
import hsdLogoWhite from '@/assets/logos/hsd-logo-white.png';

export function LandingPage() {
  return (
    <div className="min-h-dvh bg-slate-950 text-slate-100 caret-hsd-bright selection:bg-hsd/60 selection:text-white">
      <main className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col justify-center px-5 py-8 sm:py-12">
        <header className="max-w-2xl">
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

          <p className="mt-3 text-base leading-relaxed text-slate-300 sm:text-lg">
            Huawei Student Developers Süleyman Demirel Üniversitesi etkinlikleri için
            canlı bilgi yarışması. Salondaki PIN ile saniyeler içinde katıl veya yeni bir
            yarışma yönet.
          </p>
        </header>

        <section
          aria-label="Rol seçimi"
          className="mt-8 grid gap-4 sm:mt-10 lg:grid-cols-[1.25fr_1fr] lg:items-stretch"
        >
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

          <div className="grid gap-4">
            <Link
              to="/host"
              className="group flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/90 p-6 transition-colors hover:border-hsd focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-hsd-bright"
            >
              <div className="flex items-start justify-between gap-4">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-hsd/15 text-hsd-bright">
                  <Tv className="h-5 w-5" aria-hidden="true" />
                </span>
                <ArrowRight
                  className="mt-1 h-5 w-5 shrink-0 text-slate-400 transition-transform duration-150 group-hover:translate-x-1 group-hover:text-hsd-bright motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
                  aria-hidden="true"
                />
              </div>

              <div className="mt-5">
                <h2 className="text-xl font-bold tracking-tight text-slate-50">
                  Host
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
                  Oda aç, PIN paylaş ve canlı yarışmayı yönet.
                </p>
              </div>
            </Link>

            <Link
              to="/builder"
              className="group flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/90 p-6 transition-colors hover:border-hsd focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-hsd-bright"
            >
              <div className="flex items-start justify-between gap-4">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-hsd/15 text-hsd-bright">
                  <PenSquare className="h-5 w-5" aria-hidden="true" />
                </span>
                <ArrowRight
                  className="mt-1 h-5 w-5 shrink-0 text-slate-400 transition-transform duration-150 group-hover:translate-x-1 group-hover:text-hsd-bright motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
                  aria-hidden="true"
                />
              </div>

              <div className="mt-5">
                <h2 className="text-xl font-bold tracking-tight text-slate-50">
                  Quiz Builder
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
                  Soru seti oluştur, düzenle ve başlat.
                </p>
              </div>
            </Link>
          </div>
        </section>

        <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-5 text-sm text-slate-400">
          <p>Huawei Student Developers Süleyman Demirel Üniversitesi</p>
          <p>Canlı Çok Oyunculu Bilgi Yarışması</p>
        </footer>
      </main>
    </div>
  );
}
