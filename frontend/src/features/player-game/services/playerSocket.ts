import { gameSocket } from '@/services/socket';
import { SOCKET_EVENTS, type OptionId } from '@/shared/contracts';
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
 * - Odayı açan socket da oda yayınlarını (game:*) alır. Oyuncu olayları yalnızca bu
 *   sekme gerçekten oyuncu olarak katıldıysa işlenir; dev host durumu ayrıca izlenir.
 */

/** Sunucudan yanıt gelmezse kullanıcıyı sonsuz beklemede bırakmamak için */
const RESPONSE_TIMEOUT_MS = 8000;

type PendingAction = 'join' | 'submitAnswer' | 'createTestRoom' | 'hostAction';

let unsubscribers: Array<() => void> = [];
let pendingAction: PendingAction | null = null;
let timeoutId: number | null = null;

const store = usePlayerStore.getState;

function settlePending(action?: PendingAction) {
  if (action && pendingAction !== action) return;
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

/** Bu sekme bir odaya oyuncu olarak katıldı mı? */
function isPlayerInGame() {
  const { pin, phase } = store();
  return pin !== null && phase !== 'IDLE';
}

/** Bu sekme (dev modunda) bir test odasının host'u mu? */
function isDevHost() {
  return import.meta.env.DEV && store().devTestRoom.pin !== null;
}

/** Yerel geri sayıma göre süre doldu mu? (Son söz yine sunucunun) */
export function isQuestionTimeUp(now = Date.now()): boolean {
  const { currentQuestion, questionReceivedAt } = store();
  if (!currentQuestion || questionReceivedAt === null) return false;
  return now - questionReceivedAt >= currentQuestion.durationSec * 1000;
}

function ensurePlayerSocket() {
  if (unsubscribers.length > 0) return;

  gameSocket.connect();

  unsubscribers = [
    /* ---------------- Lobi ---------------- */

    gameSocket.on(SOCKET_EVENTS.PLAYER_JOINED, (payload) => {
      settlePending('join');
      store().setJoined(payload);
    }),

    gameSocket.on(SOCKET_EVENTS.ROOM_PLAYERS_UPDATED, (payload) => {
      store().setPlayerCount(payload.pin, payload.players.length);
      if (import.meta.env.DEV) {
        store().setTestRoomPlayerCount(payload.pin, payload.players.length);
      }
    }),

    gameSocket.on(SOCKET_EVENTS.ROOM_ERROR, (payload) => {
      // room:error hangi isteğe ait olduğunu söylemez; son bekleyen isteğe yönlendirilir
      const action = pendingAction;
      settlePending();
      switch (action) {
        case 'createTestRoom':
        case 'hostAction':
          store().setTestRoomError(payload.message);
          break;
        case 'submitAnswer':
          store().setAnswerRejected(payload.message);
          break;
        case 'join':
          store().setJoinError(payload.message);
          break;
        default:
          if (isPlayerInGame()) store().setGameError(payload.message);
          else store().setJoinError(payload.message);
      }
    }),

    /* ---------------- Oyun ---------------- */

    gameSocket.on(SOCKET_EVENTS.GAME_QUESTION_STARTED, (payload) => {
      settlePending('hostAction');
      if (isPlayerInGame()) store().startQuestion(payload);
      if (isDevHost()) store().setTestRoomQuestionStarted(payload);
    }),

    gameSocket.on(SOCKET_EVENTS.PLAYER_ANSWER_ACK, (payload) => {
      settlePending('submitAnswer');
      if (isPlayerInGame()) store().setAnswerAck(payload);
    }),

    gameSocket.on(SOCKET_EVENTS.GAME_QUESTION_ENDED, (payload) => {
      // Cevap onayı gelmeden soru bittiyse bekleyen cevabı kapat
      settlePending('submitAnswer');
      if (isPlayerInGame()) store().endQuestion(payload);
      if (isDevHost()) store().setTestRoomQuestionEnded();
    }),

    gameSocket.on(SOCKET_EVENTS.PLAYER_QUESTION_RESULT, (payload) => {
      if (isPlayerInGame()) store().setQuestionResult(payload);
    }),

    gameSocket.on(SOCKET_EVENTS.GAME_FINISHED, (payload) => {
      settlePending('hostAction');
      if (isPlayerInGame()) store().finishGame(payload);
      if (isDevHost()) store().setTestRoomFinished();
    }),

    /* ---------------- Sadece dev test odası (host'a özel event'ler) ---------------- */

    gameSocket.on(SOCKET_EVENTS.ROOM_CREATED, (payload) => {
      settlePending('createTestRoom');
      if (import.meta.env.DEV) store().setTestRoomCreated(payload);
    }),

    gameSocket.on(SOCKET_EVENTS.GAME_ANSWER_RECEIVED, (payload) => {
      if (isDevHost()) store().setTestRoomAnswers(payload);
    }),
  ];
}

/* ======================= Oyuncu aksiyonları ======================= */

export function joinRoom(pin: string, nickname: string) {
  ensurePlayerSocket();
  store().startJoining();
  startPending('join', () =>
    store().setJoinError('Sunucuya ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.'),
  );
  gameSocket.emit(SOCKET_EVENTS.PLAYER_JOIN_ROOM, { pin, nickname });
}

/** Şıkkı gönderir. İkinci basış ve süre dolduktan sonraki basış burada engellenir. */
export function submitAnswer(optionId: OptionId) {
  const { phase, pin, currentQuestion, answerStatus } = store();
  if (phase !== 'QUESTION_ACTIVE' || !pin || !currentQuestion) return;
  if (answerStatus !== 'idle' || isQuestionTimeUp()) return;

  store().startSubmitting(optionId);
  startPending('submitAnswer', () =>
    store().setAnswerRejected('Cevabın sunucuya ulaşmadı. Bağlantını kontrol et.'),
  );
  gameSocket.emit(SOCKET_EVENTS.PLAYER_SUBMIT_ANSWER, {
    pin,
    questionIndex: currentQuestion.questionIndex,
    optionId,
  });
}

/* ============ Sadece geliştirme modu: host ekranı olmadan test ============ */

const HOST_TIMEOUT_MESSAGE = 'Backend yanıt vermedi. localhost:8000 çalışıyor mu?';

export function createTestRoom(quizId = 'quiz_01') {
  if (!import.meta.env.DEV) return;
  ensurePlayerSocket();
  store().startCreatingTestRoom();
  startPending('createTestRoom', () => store().setTestRoomError(HOST_TIMEOUT_MESSAGE));
  gameSocket.emit(SOCKET_EVENTS.HOST_CREATE_ROOM, { quizId });
}

function emitHostAction(
  event: typeof SOCKET_EVENTS.HOST_START_GAME | typeof SOCKET_EVENTS.HOST_NEXT_QUESTION,
) {
  const { pin } = store().devTestRoom;
  if (!import.meta.env.DEV || !pin) return;
  store().setTestRoomBusy();
  startPending('hostAction', () => store().setTestRoomError(HOST_TIMEOUT_MESSAGE));
  gameSocket.emit(event, { pin });
}

export function startTestGame() {
  if (store().devTestRoom.status !== 'lobby') return;
  emitHostAction(SOCKET_EVENTS.HOST_START_GAME);
}

/** Backend bunu yalnızca soru sonucu gösterilirken kabul eder; son sorudan sonra oyunu bitirir */
export function nextTestQuestion() {
  if (store().devTestRoom.status !== 'result') return;
  emitHostAction(SOCKET_EVENTS.HOST_NEXT_QUESTION);
}

// Vite HMR bu modülü yeniden yüklediğinde eski dinleyicileri sök, çift kayıt olmasın
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    unsubscribers.forEach((off) => off());
    unsubscribers = [];
    settlePending();
  });
}
