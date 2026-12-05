import { Button } from '@/shared/ui';
import { usePlayerStore, type DevTestRoomState } from '../store/usePlayerStore';
import {
  createTestRoom,
  nextTestQuestion,
  startTestGame,
} from '../services/playerSocket';

interface DevTestRoomProps {
  onUsePin: (pin: string) => void;
  /** Bu sekme formdayken PIN'i forma yazma kısayolu gösterilir */
  canUsePin: boolean;
}

function statusText(room: DevTestRoomState): string {
  const questionNo = `${room.questionIndex + 1}/${room.totalQuestions}`;
  switch (room.status) {
    case 'lobby':
      return `Lobide ${room.playerCount} oyuncu var.`;
    case 'question':
      return `Soru ${questionNo} sürüyor. ${room.answeredCount}/${room.playerCount} oyuncu cevapladı.`;
    case 'result':
      return `Soru ${questionNo} bitti.`;
    case 'finished':
      return 'Oyun bitti.';
    default:
      return '';
  }
}

/**
 * Sadece geliştirme modunda (import.meta.env.DEV) render edilir.
 * Host ekranı hazır olana kadar quiz_01 için oda açar ve oyunu yönetir.
 * Host aksiyonlarını yalnızca odayı açan socket yapabilir: başlat/sonraki butonları
 * bu yüzden odayı açan sekmede çalışır. Oyuncu olarak başka sekmeden katılın.
 */
export function DevTestRoom({ onUsePin, canUsePin }: DevTestRoomProps) {
  const room = usePlayerStore((state) => state.devTestRoom);
  const { status, pin, quizTitle, busy, error } = room;
  const isLastQuestion = room.questionIndex + 1 >= room.totalQuestions;

  return (
    <aside
      aria-label="Geliştirme aracı: test odası"
      className="rounded-xl border border-dashed border-slate-700 p-4"
    >
      <p className="text-sm font-semibold text-slate-300">Geliştirme aracı</p>
      <p className="mt-1 text-sm text-slate-400">
        Host ekranı olmadan quiz_01 için oda açar ve oyunu yönetir. Oyuncu olarak başka
        sekmeden katıl.
      </p>

      {pin && (
        <div className="mt-4 rounded-lg bg-slate-900 px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm text-slate-400">Test odası PIN'i</p>
              <p className="text-2xl font-bold tabular-nums tracking-[0.12em] text-slate-50 select-all">
                {pin}
              </p>
              {quizTitle && <p className="truncate text-sm text-slate-400">{quizTitle}</p>}
            </div>
            {canUsePin && status === 'lobby' && (
              <Button variant="secondary" onClick={() => onUsePin(pin)} className="shrink-0">
                PIN'i forma yaz
              </Button>
            )}
          </div>
          <p className="mt-3 text-sm font-medium text-slate-200" aria-live="polite">
            {statusText(room)}
          </p>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-3 text-sm text-hsd-bright">
          {error}
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {status === 'lobby' && (
          <Button variant="secondary" onClick={startTestGame} disabled={busy}>
            {busy ? 'Başlatılıyor…' : 'Oyunu başlat'}
          </Button>
        )}

        {(status === 'question' || status === 'result') && (
          <Button
            variant="secondary"
            onClick={nextTestQuestion}
            disabled={status !== 'result' || busy}
            aria-describedby={status === 'question' ? 'dev-next-hint' : undefined}
          >
            {isLastQuestion ? 'Oyunu bitir' : 'Sonraki soru'}
          </Button>
        )}

        {(status === 'idle' || status === 'creating' || status === 'finished') && (
          <Button
            variant="secondary"
            onClick={() => createTestRoom()}
            disabled={status === 'creating'}
          >
            {status === 'creating'
              ? 'Oda açılıyor…'
              : pin
                ? 'Yeni test odası aç'
                : 'Test odası aç'}
          </Button>
        )}
      </div>

      {status === 'question' && (
        <p id="dev-next-hint" className="mt-2 text-sm text-slate-400">
          Süre bitince ya da herkes cevaplayınca aktif olur.
        </p>
      )}
    </aside>
  );
}
