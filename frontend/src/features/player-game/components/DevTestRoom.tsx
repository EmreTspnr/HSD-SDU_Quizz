import { Button } from '@/shared/ui';
import { usePlayerStore } from '../store/usePlayerStore';
import { createTestRoom } from '../services/playerSocket';

interface DevTestRoomProps {
  onUsePin: (pin: string) => void;
}

/**
 * Sadece geliştirme modunda (import.meta.env.DEV) render edilir.
 * Host ekranı hazır olana kadar host:create_room ile quiz_01 için oda açar.
 * Not: Aynı sekmede açılan oda ile oyuncu aynı socket'i paylaşır; gerçekçi test için
 * odayı bir sekmede açıp başka bir sekmeden katılın.
 */
export function DevTestRoom({ onUsePin }: DevTestRoomProps) {
  const { status, pin, quizTitle, error } = usePlayerStore((state) => state.devTestRoom);
  const isCreating = status === 'creating';

  return (
    <aside
      aria-label="Geliştirme aracı: test odası"
      className="rounded-xl border border-dashed border-slate-700 p-4"
    >
      <p className="text-sm font-semibold text-slate-300">Geliştirme aracı</p>
      <p className="mt-1 text-sm text-slate-400">
        Host ekranı olmadan quiz_01 için oda açar. Sadece dev modunda görünür.
      </p>

      {pin && (
        <div className="mt-4 flex items-center justify-between gap-3 rounded-lg bg-slate-900 px-4 py-3">
          <div className="min-w-0">
            <p className="text-sm text-slate-400">Test odası PIN'i</p>
            <p className="text-2xl font-bold tabular-nums tracking-[0.12em] text-slate-50 select-all">
              {pin}
            </p>
            {quizTitle && <p className="truncate text-sm text-slate-400">{quizTitle}</p>}
          </div>
          <Button variant="secondary" onClick={() => onUsePin(pin)} className="shrink-0">
            PIN'i forma yaz
          </Button>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-3 text-sm text-hsd-bright">
          {error}
        </p>
      )}

      <Button
        variant="secondary"
        onClick={() => createTestRoom()}
        disabled={isCreating}
        className="mt-4"
      >
        {isCreating ? 'Oda açılıyor…' : pin ? 'Yeni test odası aç' : 'Test odası aç'}
      </Button>
    </aside>
  );
}
