import { useEffect, useState } from 'react';

/** Soru süresi yerel saate göre dolduğunda true olur (tek setTimeout, interval yok). */
export function useTimeUp(receivedAt: number | null, durationSec: number): boolean {
  const deadline = receivedAt === null ? null : receivedAt + durationSec * 1000;
  const [timeUp, setTimeUp] = useState(() => deadline !== null && Date.now() >= deadline);

  useEffect(() => {
    if (deadline === null) return;
    const remaining = deadline - Date.now();
    if (remaining <= 0) {
      setTimeUp(true);
      return;
    }
    setTimeUp(false);
    const id = window.setTimeout(() => setTimeUp(true), remaining);
    return () => window.clearTimeout(id);
  }, [deadline]);

  return timeUp;
}
