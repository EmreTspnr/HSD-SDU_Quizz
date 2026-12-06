import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Loader2, Play, Users, Wifi } from 'lucide-react';
import hsdLogoWhite from '@/assets/logos/hsd-logo-white.png';
import { useHostStore } from '../store/useHostStore';
import { resetHostedGame, startHostedGame } from '../services/hostSocket';
import { buildLobbyJoinUrl } from '../utils/qrCode';
import { LobbyQrCode } from './LobbyQrCode';

function formatPin(pin: string): string {
  const digits = pin.replace(/\s+/g, '');
  if (digits.length === 6) return `${digits.slice(0, 3)} ${digits.slice(3)}`;
  return pin;
}

export function HostLobbyScreen() {
  const pin = useHostStore((state) => state.pin);
  const quizTitle = useHostStore((state) => state.quizTitle);
  const totalQuestions = useHostStore((state) => state.totalQuestions);
  const players = useHostStore((state) => state.players);
  const isBusy = useHostStore((state) => state.isBusy);

  const [copied, setCopied] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const copyTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    headingRef.current?.focus();
    return () => {
      if (copyTimeoutRef.current !== null) {
        window.clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

  if (!pin) return null;

  const playUrl = `${window.location.origin}/play`;
  const qrPlayUrl = buildLobbyJoinUrl(window.location.origin, pin);
  const isLocalhost =
    window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

  const handleCopyPin = async () => {
    let didCopy = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(pin);
        didCopy = true;
      }
    } catch {
      didCopy = false;
    }

    if (!didCopy) {
      const textarea = document.createElement('textarea');
      textarea.value = pin;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.top = '-9999px';
      textarea.style.left = '-9999px';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        didCopy = document.execCommand('copy');
      } catch {
        didCopy = false;
      } finally {
        document.body.removeChild(textarea);
      }
    }

    if (didCopy) {
      setCopied(true);
      if (copyTimeoutRef.current !== null) {
        window.clearTimeout(copyTimeoutRef.current);
      }
      copyTimeoutRef.current = window.setTimeout(() => {
        setCopied(false);
        copyTimeoutRef.current = null;
      }, 1800);
    }
  };

  return (
    <section aria-labelledby="host-lobby-heading" className="mx-auto w-full max-w-5xl">
      {/* Üst Hero: Projeksiyon PIN + Başlat kontrolü */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-stretch">
        <div className="flex flex-col justify-between rounded-2xl bg-hsd px-5 py-7 text-white shadow-[0_22px_50px_-18px_rgb(199_0_11/0.6)] sm:px-9 sm:py-10">
          <div>
            <p className="text-base font-semibold text-white/85 sm:text-lg">
              Katılmak için{' '}
              <span className="font-black text-white underline decoration-white/50 underline-offset-4 [overflow-wrap:anywhere]">
                {playUrl}
              </span>{' '}
              adresine gir ve PIN&apos;i yaz:
            </p>

            {isLocalhost && (
              <p className="mt-3 flex items-start gap-2 rounded-xl bg-black/25 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-white/90 sm:text-sm">
                <Wifi className="mt-0.5 h-4 w-4 shrink-0 text-white" aria-hidden="true" />
                <span>
                  Telefonlar <code className="font-bold">localhost</code> adresini açamaz. Salondan
                  katılım için bu sayfayı bilgisayarının yerel ağ IP&apos;siyle aç (örn.{' '}
                  <code className="font-bold">http://192.168.x.x:5173/host</code>).
                </span>
              </p>
            )}

            <div className="mt-5 flex flex-wrap items-center gap-4">
              <h1
                id="host-lobby-heading"
                ref={headingRef}
                tabIndex={-1}
                className="text-[clamp(2.5rem,8vw,5.5rem)] font-black leading-none tracking-[0.04em] tabular-nums text-white outline-none"
              >
                {formatPin(pin)}
              </h1>

              <button
                type="button"
                onClick={() => void handleCopyPin()}
                className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl bg-black/25 px-4 text-sm font-bold text-white transition-colors hover:bg-black/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Kopyalandı
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    PIN&apos;i kopyala
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/20 pt-4 text-sm font-semibold text-white/90">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="[overflow-wrap:anywhere]">{quizTitle}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{totalQuestions} soru</span>
            </div>
            <img
              src={hsdLogoWhite}
              alt="HSD - Huawei Student Developers"
              width={1024}
              height={296}
              className="h-6 w-auto shrink-0 opacity-95 sm:h-7"
            />
          </div>
        </div>

        {/* Sağ Aksiyon Paneli */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
          <div>
            <div
              className="flex items-center gap-3"
              aria-live="polite"
              aria-atomic="true"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800 text-slate-100">
                <Users className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <p className="text-3xl font-black leading-none tabular-nums text-slate-50">
                  {players.length}
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-400">
                  {players.length === 1 ? 'oyuncu hazır' : 'oyuncu lobide'}
                </p>
              </div>
            </div>

            {players.length === 0 && (
              <p className="mt-4 text-sm text-slate-400">
                En az 1 oyuncu PIN ile katıldığında oyunu başlatabilirsin.
              </p>
            )}
          </div>

          <div className="mt-5 flex items-center gap-4 border-t border-slate-800 pt-5">
            <LobbyQrCode url={qrPlayUrl} className="w-32 shrink-0 sm:w-36" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-slate-100">QR ile katıl</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                Kameranla okutup doğrudan{' '}
                <span className="font-semibold text-slate-100">/play</span> sayfasını aç.
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              disabled={players.length === 0 || isBusy}
              onClick={startHostedGame}
              className="inline-flex h-14 w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-hsd px-5 text-lg font-black text-white shadow-[0_14px_30px_-14px_rgb(199_0_11/0.6)] transition-colors hover:bg-hsd-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-hsd-bright disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500 disabled:shadow-none"
            >
              {isBusy ? (
                <Loader2 className="h-5 w-5 motion-safe:animate-spin" aria-hidden="true" />
              ) : (
                <Play className="h-5 w-5" aria-hidden="true" />
              )}
              Oyunu Başlat
            </button>

            <button
              type="button"
              onClick={resetHostedGame}
              className="inline-flex h-10 w-full cursor-pointer items-center justify-center rounded-xl border border-slate-800 bg-slate-950/60 text-sm font-semibold text-slate-300 transition-colors hover:border-slate-600 hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-100"
            >
              Odayı Kapat
            </button>
          </div>
        </div>
      </div>

      {/* Oyuncu Listesi */}
      <div className="mt-8">
        <h2 className="text-lg font-bold text-slate-200">Katılan Oyuncular</h2>

        {players.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-12 text-center">
            <p className="text-base font-semibold text-slate-300">Oyuncular bekleniyor…</p>
            <p className="mt-1 text-sm text-slate-500">
              Katılan herkesin takma adı anında burada görünecek.
            </p>
          </div>
        ) : (
          <ul
            aria-live="polite"
            className="mt-4 flex flex-wrap gap-3"
          >
            {players.map((player) => (
              <li
                key={player.id}
                className="rounded-xl border border-slate-700 bg-slate-900 px-5 py-3 text-lg font-extrabold text-slate-50 motion-safe:animate-name-in [overflow-wrap:anywhere]"
              >
                {player.nickname}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
