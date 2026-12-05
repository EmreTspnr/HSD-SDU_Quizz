import { gameSocket } from '@/services/socket';
import { SOCKET_EVENTS } from '@/shared/contracts';
import { usePlayerStore } from '../store/usePlayerStore';

/**
 * Oyuncu tarafının socket katmanı.
 *
 * - Dinleyiciler uygulama ömrü boyunca yalnızca BİR kez kurulur (ilk aksiyonda, lazy).
 *   Component mount/unmount'una bağlı değildir: sayfa değişse de bağlantı ve
 *   dinleyiciler yaşar, StrictMode'un çift mount'u çift dinleyici üretmez.
 * - Backend, lobideki oyuncunun bağlantısı koparsa onu odadan sildiği için
 *   burada asla disconnect çağrılmaz.
 * - Dinleyiciler yalnızca usePlayerStore action'larını çağırır; UI store'u okur.
 */

/** Sunucudan yanıt gelmezse kullanıcıyı sonsuz beklemede bırakmamak için */
const RESPONSE_TIMEOUT_MS = 8000;

type PendingAction = 'join' | 'createTestRoom';

let unsubscribers: Array<() => void> = [];
let pendingAction: PendingAction | null = null;
let timeoutId: number | null = null;

function settlePending() {
  pendingAction = null;
  if (timeoutId !== null) {
    window.clearTimeout(timeoutId);
    timeoutId = null;
  }
}

function startPending(action: PendingAction, onTimeout: () => void) {
  settlePending();
  pendingAction = action;
  timeoutId = window.setTimeout(() => {
    if (pendingAction !== action) return;
    settlePending();
    onTimeout();
  }, RESPONSE_TIMEOUT_MS);
}

function ensurePlayerSocket() {
  if (unsubscribers.length > 0) return;

  const store = usePlayerStore.getState;
  gameSocket.connect();

  unsubscribers = [
    gameSocket.on(SOCKET_EVENTS.PLAYER_JOINED, (payload) => {
      if (pendingAction === 'join') settlePending();
      store().setJoined(payload);
    }),

    gameSocket.on(SOCKET_EVENTS.ROOM_PLAYERS_UPDATED, (payload) => {
      store().setPlayerCount(payload.pin, payload.players.length);
    }),

    gameSocket.on(SOCKET_EVENTS.ROOM_ERROR, (payload) => {
      // room:error hangi isteğe ait olduğunu söylemez; son bekleyen isteğe yönlendirilir
      const action = pendingAction;
      settlePending();
      if (action === 'createTestRoom') {
        store().setTestRoomError(payload.message);
      } else {
        store().setJoinError(payload.message);
      }
    }),

    // Yalnızca dev "Test odası aç" aracı kullanır; host ekranı hazır olunca kaldırılabilir
    gameSocket.on(SOCKET_EVENTS.ROOM_CREATED, (payload) => {
      if (pendingAction === 'createTestRoom') settlePending();
      store().setTestRoomCreated(payload);
    }),
  ];
}

export function joinRoom(pin: string, nickname: string) {
  ensurePlayerSocket();
  usePlayerStore.getState().startJoining();
  startPending('join', () =>
    usePlayerStore
      .getState()
      .setJoinError('Sunucuya ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.'),
  );
  gameSocket.emit(SOCKET_EVENTS.PLAYER_JOIN_ROOM, { pin, nickname });
}

/** Sadece geliştirme modunda: host ekranı olmadan test odası açar */
export function createTestRoom(quizId = 'quiz_01') {
  if (!import.meta.env.DEV) return;
  ensurePlayerSocket();
  usePlayerStore.getState().startCreatingTestRoom();
  startPending('createTestRoom', () =>
    usePlayerStore
      .getState()
      .setTestRoomError('Backend yanıt vermedi. localhost:8000 çalışıyor mu?'),
  );
  gameSocket.emit(SOCKET_EVENTS.HOST_CREATE_ROOM, { quizId });
}

// Vite HMR bu modülü yeniden yüklediğinde eski dinleyicileri sök, çift kayıt olmasın
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    unsubscribers.forEach((off) => off());
    unsubscribers = [];
    settlePending();
  });
}
