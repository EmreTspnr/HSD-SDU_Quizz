import { useEffect, useRef } from 'react';
import { Users } from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';

function playerCountText(count: number): string {
  if (count <= 1) return 'Şimdilik sadece sen varsın';
  return `${count} oyuncu katıldı`;
}

export function WaitingScreen() {
  const nickname = usePlayerStore((state) => state.nickname);
  const quizTitle = usePlayerStore((state) => state.quizTitle);
  const playerCount = usePlayerStore((state) => state.playerCount);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Form kaybolup bu ekran geldiğinde odak boşa düşmesin, ekran okuyucu başlığı okusun
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <section aria-labelledby="waiting-heading">
      <h1
        id="waiting-heading"
        ref={headingRef}
        tabIndex={-1}
        className="text-[2.5rem] font-black leading-none tracking-[-0.03em] text-slate-50 outline-none"
      >
        Adın ekranda!
      </h1>

      <div className="mt-7 rounded-2xl bg-hsd px-5 py-9 text-center shadow-[0_18px_40px_-16px_rgb(199_0_11/0.55)] motion-safe:animate-name-in">
        <p className="text-[clamp(1.75rem,9vw,2.75rem)] font-black leading-tight tracking-[-0.02em] text-white [overflow-wrap:anywhere]">
          {nickname}
        </p>
      </div>

      {quizTitle && (
        <p className="mt-8 text-xl font-bold leading-snug text-slate-100 text-balance">
          {quizTitle}
        </p>
      )}

      <p
        className="mt-3 flex items-center gap-2.5 text-base text-slate-300"
        aria-live="polite"
        aria-atomic="true"
      >
        <Users className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
        <span className="tabular-nums">{playerCountText(playerCount)}</span>
      </p>

      <p className="mt-10 flex items-start gap-3 border-t border-slate-800 pt-5 text-base text-slate-400">
        <span className="relative mt-2 flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
          <span className="absolute inline-flex h-full w-full rounded-full bg-hsd-bright opacity-60 motion-safe:animate-ping" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-hsd-bright" />
        </span>
        Host oyunu başlatınca ilk soru burada açılacak.
      </p>
    </section>
  );
}
