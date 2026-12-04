import { useEffect, useState } from 'react';

interface TimerBarProps {
  durationSec: number;
  startedAt: number;
}

export function TimerBar({ durationSec, startedAt }: TimerBarProps) {
  const [remainingSec, setRemainingSec] = useState(durationSec);

  useEffect(() => {
    const update = () => {
      const elapsedSec = (Date.now() - startedAt) / 1000;
      setRemainingSec(Math.max(0, durationSec - elapsedSec));
    };
    update();
    const interval = window.setInterval(update, 100);
    return () => window.clearInterval(interval);
  }, [durationSec, startedAt]);

  const ratio = durationSec > 0 ? Math.min(100, (remainingSec / durationSec) * 100) : 0;

  return (
    <div className="w-full space-y-1.5">
      <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
        <span>Kalan Süre</span>
        <span>{Math.ceil(remainingSec)} sn</span>
      </div>
      <div className="h-3 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className={`h-full transition-all duration-100 ${
            ratio > 30 ? 'bg-emerald-500' : 'bg-rose-500'
          }`}
          style={{ width: `${ratio}%` }}
        />
      </div>
    </div>
  );
}
