import type { ReactNode } from 'react';

/** Ekranların altındaki "sırada ne var" satırı; canlı nokta beklenen bir şey olduğunu gösterir */
export function StatusNote({ children }: { children: ReactNode }) {
  return (
    <p className="mt-10 flex items-start gap-3 border-t border-slate-800 pt-5 text-base text-slate-400">
      <span className="relative mt-2 flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
        <span className="absolute inline-flex h-full w-full rounded-full bg-hsd-bright opacity-60 motion-safe:animate-ping" />
        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-hsd-bright" />
      </span>
      {children}
    </p>
  );
}
