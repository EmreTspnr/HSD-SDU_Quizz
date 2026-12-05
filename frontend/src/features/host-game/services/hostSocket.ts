import { gameSocket } from '@/services/socket';
import { SOCKET_EVENTS, type RoomErrorPayload } from '@/shared/contracts';
import { useHostStore } from '../store/useHostStore';

/**
 * [FE 1] Host tarafının Socket.IO katmanı.
 *
 * - Dinleyiciler yalnızca ilk aksiyonda tek sefer kurulur (StrictMode çift mount koruması).
 * - Sayfa yeniden render olsa da açık oda bağlantısı koparılmaz.
 * - Sunucu yanıt vermezse 10 sn sonunda kullanıcıya net hata mesajı döner
 *   (backend MongoDB serverSelectionTimeoutMS=5000 ms sonrası SERVER_ERROR yetişebilsin diye).
 */
const RESPONSE_TIMEOUT_MS = 10_000;

type PendingHostAction = 'createRoom' | 'startGame' | 'endQuestion' | 'nextQuestion';

let unsubscribers: Array<() => void> = [];
let pendingAction: PendingHostAction | null = null;
let timeoutId: number | null = null;
let socketUsedForHosting = false;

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

function formatRoomErrorMessage(payload: RoomErrorPayload): string {
  const rawMessage = payload.message?.trim();
  switch (payload.code) {
    case 'SERVER_ERROR':
      return rawMessage
        ? `${rawMessage} Backend ve MongoDB veritabanı bağlantısını kontrol et.`
        : 'Sunucu veya veritabanı hatası oluştu. Backend ve MongoDB bağlantısını kontrol et.';
    case 'QUIZ_NOT_FOUND':
      return rawMessage || 'Seçilen quiz sunucuda bulunamadı veya silinmiş.';
    case 'ROOM_NOT_FOUND':
      return rawMessage
        ? `${rawMessage} Oda kapanmış veya sunucu yeniden başlatılmış olabilir.`
        : 'Oda sunucuda artık bulunamıyor. Yeni bir oda açman gerekebilir.';
    case 'UNAUTHORIZED_HOST':
      return rawMessage
        ? `${rawMessage} Host bağlantısı yenilendiyse odayı kapatıp yeniden aç.`
        : 'Bu odayı yönetme yetkin yok. Odayı kapatıp yeniden aç.';
    case 'GAME_ALREADY_STARTED':
      return rawMessage || 'Bu odadaki yarışma zaten başlatılmış.';
    default:
      return rawMessage || 'Oda işlemi sırasında beklenmeyen bir hata oluştu.';
  }
}

function ensureHostSocket() {
  socketUsedForHosting = true;
  gameSocket.connect();

  if (unsubscribers.length > 0) return;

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
      store().setError(formatRoomErrorMessage(payload));
    }),

    gameSocket.onLifecycle('connect_error', (detail) => {
      if (pendingAction === null && !isHosting()) return;
      settlePending();
      const detailMessage =
        detail instanceof Error && detail.message.trim() ? ` (${detail.message.trim()})` : '';
      store().setError(
        `Sunucu ile canlı bağlantı kurulamadı${detailMessage}. Backend sunucusunu ve ağ bağlantısını kontrol et.`,
      );
    }),

    gameSocket.onLifecycle('disconnect', (reason) => {
      if (reason === 'io client disconnect') return;
      if (isHosting() && store().phase !== 'GAME_OVER') {
        settlePending();
        store().setError(
          'Sunucu bağlantısı beklenmedik şekilde kesildi. Odayı kapatıp yeniden açman gerekebilir.',
        );
        return;
      }
      if (pendingAction !== null) {
        settlePending();
        store().setError('İşlem sırasında sunucu bağlantısı kesildi. Lütfen tekrar dene.');
      }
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
    'Sunucudan oda yanıtı gelmedi. Backend ve MongoDB bağlantısının çalıştığından emin ol.',
  );
  gameSocket.emit(SOCKET_EVENTS.HOST_CREATE_ROOM, { quizId: trimmed });
}

export function startHostedGame(): void {
  const { pin, phase } = store();
  if (!pin || phase !== 'LOBBY') return;
  ensureHostSocket();
  startPending('startGame', 'Oyun başlatılamadı. Bağlantını kontrol edip tekrar dene.');
  gameSocket.emit(SOCKET_EVENTS.HOST_START_GAME, { pin });
}

export function endCurrentQuestion(): void {
  const { pin, phase } = store();
  if (!pin || phase !== 'QUESTION_ACTIVE') return;
  ensureHostSocket();
  startPending('endQuestion', 'Soru sonlandırılamadı. Birkaç saniye içinde otomatik bitecek.');
  gameSocket.emit(SOCKET_EVENTS.HOST_END_QUESTION, { pin });
}

export function goToNextQuestion(): void {
  const { pin, phase } = store();
  if (!pin || phase !== 'QUESTION_RESULT') return;
  ensureHostSocket();
  startPending('nextQuestion', 'Sonraki aşamaya geçilemedi. Tekrar dene.');
  gameSocket.emit(SOCKET_EVENTS.HOST_NEXT_QUESTION, { pin });
}

export function resetHostedGame(): void {
  const shouldDisconnect = isHosting() || pendingAction !== null || socketUsedForHosting;
  settlePending();
  store().reset();
  if (shouldDisconnect) {
    socketUsedForHosting = false;
    gameSocket.disconnect();
  }
}

// Vite HMR bu modülü yeniden yüklediğinde eski dinleyicileri sök, çift kayıt olmasın
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    unsubscribers.forEach((off) => off());
    unsubscribers = [];
    socketUsedForHosting = false;
    settlePending();
  });
}
