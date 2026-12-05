import { gameSocket } from '@/services/socket';
import { SOCKET_EVENTS } from '@/shared/contracts';
import { useHostStore } from '../store/useHostStore';

/**
 * [FE 1] Host tarafının Socket.IO katmanı.
 *
 * - Dinleyiciler yalnızca ilk aksiyonda tek sefer kurulur (StrictMode çift mount koruması).
 * - Sayfa yeniden render olsa da açık oda bağlantısı koparılmaz.
 * - Sunucu yanıt vermezse 8 sn sonunda kullanıcıya net hata mesajı döner.
 */
const RESPONSE_TIMEOUT_MS = 8000;

type PendingHostAction = 'createRoom' | 'startGame' | 'endQuestion' | 'nextQuestion';

let unsubscribers: Array<() => void> = [];
let pendingAction: PendingHostAction | null = null;
let timeoutId: number | null = null;

const store = useHostStore.getState;

function settlePending(action?: PendingHostAction) {
  if (action && pendingAction !== action) return;
  pendingAction = null;
  if (timeoutId !== null) {
    window.clearTimeout(timeoutId);
    timeoutId = null;
  }
}

function startPending(action: PendingHostAction, timeoutMessage: string) {
  settlePending();
  pendingAction = action;
  store().setError(null);
  store().setBusy(true);

  timeoutId = window.setTimeout(() => {
    if (pendingAction !== action) return;
    settlePending();
    store().setError(timeoutMessage);
  }, RESPONSE_TIMEOUT_MS);
}

function isHosting(): boolean {
  const { pin, phase } = store();
  return pin !== null && phase !== 'IDLE';
}

function ensureHostSocket() {
  if (unsubscribers.length > 0) return;

  gameSocket.connect();

  unsubscribers = [
    gameSocket.on(SOCKET_EVENTS.ROOM_CREATED, (payload) => {
      if (pendingAction !== 'createRoom') return;
      settlePending('createRoom');
      store().setRoomCreated(payload);
    }),

    gameSocket.on(SOCKET_EVENTS.ROOM_PLAYERS_UPDATED, (payload) => {
      if (!isHosting()) return;
      store().setPlayers(payload.pin, payload.players);
    }),

    gameSocket.on(SOCKET_EVENTS.GAME_QUESTION_STARTED, (payload) => {
      if (!isHosting()) return;
      settlePending();
      store().startQuestion(payload);
    }),

    gameSocket.on(SOCKET_EVENTS.GAME_ANSWER_RECEIVED, (payload) => {
      if (!isHosting()) return;
      store().setAnswerProgress(payload);
    }),

    gameSocket.on(SOCKET_EVENTS.GAME_QUESTION_ENDED, (payload) => {
      if (!isHosting()) return;
      settlePending('endQuestion');
      store().endQuestion(payload);
    }),

    gameSocket.on(SOCKET_EVENTS.GAME_FINISHED, (payload) => {
      if (!isHosting()) return;
      settlePending('nextQuestion');
      store().finishGame(payload);
    }),

    gameSocket.on(SOCKET_EVENTS.ROOM_ERROR, (payload) => {
      if (pendingAction === null && !isHosting()) return;
      settlePending();
      store().setError(payload.message);
    }),
  ];
}

export function createHostRoom(quizId: string): void {
  const trimmed = quizId.trim();
  if (!trimmed) {
    store().setError('Oda açmak için geçerli bir quiz seçmelisin.');
    return;
  }
  ensureHostSocket();
  startPending(
    'createRoom',
    'Sunucudan oda yanıtı gelmedi. Backend sunucusunun çalıştığından emin ol.',
  );
  gameSocket.emit(SOCKET_EVENTS.HOST_CREATE_ROOM, { quizId: trimmed });
}

export function startHostedGame(): void {
  const { pin } = store();
  if (!pin) return;
  ensureHostSocket();
  startPending('startGame', 'Oyun başlatılamadı. Bağlantını kontrol edip tekrar dene.');
  gameSocket.emit(SOCKET_EVENTS.HOST_START_GAME, { pin });
}

export function endCurrentQuestion(): void {
  const { pin } = store();
  if (!pin) return;
  ensureHostSocket();
  startPending('endQuestion', 'Soru sonlandırılamadı. Birkaç saniye içinde otomatik bitecek.');
  gameSocket.emit(SOCKET_EVENTS.HOST_END_QUESTION, { pin });
}

export function goToNextQuestion(): void {
  const { pin } = store();
  if (!pin) return;
  ensureHostSocket();
  startPending('nextQuestion', 'Sonraki aşamaya geçilemedi. Tekrar dene.');
  gameSocket.emit(SOCKET_EVENTS.HOST_NEXT_QUESTION, { pin });
}

export function resetHostedGame(): void {
  settlePending();
  store().reset();
}

// Vite HMR bu modülü yeniden yüklediğinde eski dinleyicileri sök, çift kayıt olmasın
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    unsubscribers.forEach((off) => off());
    unsubscribers = [];
    settlePending();
  });
}
