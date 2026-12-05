import { gameSocket } from '@/services/socket';
import {
  SOCKET_EVENTS,
  type OptionId,
  type PlayerRejoinedPayload,
  type PlayerRejoinRoomPayload,
  type RoomClosedPayload,
  type RoomErrorPayload,
} from '@/shared/contracts';
import { usePlayerStore } from '../store/usePlayerStore';
import {
  clearPlayerSession,
  loadPlayerSession,
  savePlayerSession,
  type PlayerSession,
} from './playerSession';

/**
 * Oyuncu tarafının socket katmanı.
 *
 * - Dinleyiciler uygulama ömrü boyunca yalnızca BİR kez kurulur (ilk aksiyonda, lazy).
 *   Component mount/unmount'una bağlı değildir: sayfa değişse de bağlantı ve
 *   dinleyiciler yaşar, StrictMode'un çift mount'u çift dinleyici üretmez.
 * - Burada asla disconnect çağrılmaz. Bağlantı koparsa (ya da sayfa yenilenirse) her
 *   `connect` olayında kayıtlı oturumla player:rejoin_room gönderilir.
 * - Dinleyiciler yalnızca usePlayerStore action'larını çağırır; UI store'u okur.
 * - Odayı açan socket da oda yayınlarını (game:*) alır. Oyuncu olayları yalnızca bu
 *   sekme gerçekten oyuncu olarak katıldıysa işlenir; dev host durumu ayrıca izlenir.
 */

/** Sunucudan yanıt gelmezse kullanıcıyı sonsuz beklemede bırakmamak için */
const RESPONSE_TIMEOUT_MS = 8000;
/**
 * Ortak socket istemcisi 5 denemeden sonra yeniden bağlanmayı bırakır ve socket'i yine de
 * "aktif" saydığı için connect() o noktada bir şey yapmaz. Oyuncu kopukken denemeler bu
 * kadar süre tamamen durursa bağlantıyı kapatıp baştan açarız (zaten kopuk olduğu için
 * sunucu tarafında bir etkisi yok).
 */
const RECONNECT_CHECK_MS = 5000;
const RECONNECT_STALL_MS = 15000;
/** Sunucu rejoin'i geçici bir hatayla reddederse (ör. SERVER_ERROR) tekrar deneme aralığı */
const REJOIN_RETRY_MS = 3000;

/**
 * services/socket/types.ts'teki event haritasında olmayan yeniden bağlanma event'leri.
 * O dosya host tarafıyla ortak olduğu için değiştirmiyoruz. Gerçek ve mock istemci
 * event adını olduğu gibi ilettiğinden burada yalnızca tipi genişletmek yeterli.
 */
interface ReconnectServerEvents {
  [SOCKET_EVENTS.PLAYER_REJOINED]: (payload: PlayerRejoinedPayload) => void;
  [SOCKET_EVENTS.ROOM_CLOSED]: (payload: RoomClosedPayload) => void;
}
interface ReconnectSocket {
  on<E extends keyof ReconnectServerEvents>(
    event: E,
    handler: ReconnectServerEvents[E],
  ): () => void;
  emit(event: typeof SOCKET_EVENTS.PLAYER_REJOIN_ROOM, payload: PlayerRejoinRoomPayload): void;
}
const reconnectSocket = gameSocket as unknown as ReconnectSocket;

type PendingAction = 'join' | 'rejoin' | 'submitAnswer' | 'createTestRoom' | 'hostAction';

let unsubscribers: Array<() => void> = [];
/**
 * Sayfa açılışında localStorage'dan okunan, henüz player:rejoined ile doğrulanmamış oturum.
 * Doğrulanınca token store'a geçer ve bu alan boşalır.
 */
let resumeSession: PlayerSession | null = null;
let rejoinRetryId: number | null = null;
/** Son bağlantı hareketi (kopma ya da başarısız deneme); denemelerin durduğunu anlamak için */
let lastReconnectActivity = Date.now();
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

/**
 * Bu sekmenin oturumu. Önce bellekteki (store) token kullanılır; localStorage yalnızca
 * sayfa açılışında okunur. Böylece aynı tarayıcıda iki sekmede iki farklı oyuncu varken
 * biri kopunca diğerinin (en son kaydedilen) token'ıyla geri dönmez.
 */
function currentSession(): PlayerSession | null {
  const { pin, reconnectToken } = store();
  if (pin && reconnectToken) return { pin, reconnectToken };
  return resumeSession;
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

/* ======================= Yeniden bağlanma ======================= */

function clearRejoinRetry() {
  if (rejoinRetryId !== null) {
    window.clearTimeout(rejoinRetryId);
    rejoinRetryId = null;
  }
}

function sendRejoin() {
  clearRejoinRetry();
  const session = currentSession();
  if (!session) return;
  if (store().connection === 'online') store().setReconnecting();
  // Yanıt gelmezse bağlıysak yeniden sor; bağlı değilsek bir sonraki connect zaten soracak
  startPending('rejoin', () => {
    if (gameSocket.isConnected()) sendRejoin();
  });
  reconnectSocket.emit(SOCKET_EVENTS.PLAYER_REJOIN_ROOM, session);
}

/**
 * Kopukken yeniden bağlanmayı garantiye al. force: ağ geri geldi / sayfa yeniden göründü,
 * bekleme süresini (backoff) beklemeden hemen dene.
 */
function nudgeReconnect(force = false) {
  if (store().connection !== 'reconnecting' || gameSocket.isConnected()) return;
  if (!force && Date.now() - lastReconnectActivity < RECONNECT_STALL_MS) return;
  lastReconnectActivity = Date.now();
  gameSocket.disconnect();
  gameSocket.connect();
}

function forgetSession() {
  resumeSession = null;
  clearRejoinRetry();
  clearPlayerSession();
}

function handleRejoinError(payload: RoomErrorPayload) {
  const terminal = payload.code === 'INVALID_TOKEN' || payload.code === 'ROOM_NOT_FOUND';
  if (!terminal) {
    // Geçici hata: oturumu koru, biraz sonra yeniden dene
    rejoinRetryId = window.setTimeout(() => {
      rejoinRetryId = null;
      if (gameSocket.isConnected()) sendRejoin();
    }, REJOIN_RETRY_MS);
    return;
  }

  const pin = currentSession()?.pin ?? null;
  forgetSession();

  // Final ekranındayken oda temizlendiyse sonucu göstermeye devam et
  if (store().phase === 'GAME_OVER') {
    store().dropSession();
    return;
  }

  if (payload.code === 'ROOM_NOT_FOUND') {
    store().setRejoinFailed('Önceki oyunun odası artık açık değil. Yeni bir PIN ile katıl.', null);
  } else {
    // Oda duruyor ama oyuncu düşmüş (ör. lobide 20 sn dönmedi): aynı PIN ile yeniden katılabilir
    store().setRejoinFailed(payload.message, pin);
  }
}

function ensurePlayerSocket() {
  if (unsubscribers.length > 0) return;

  gameSocket.connect();

  const onOnline = () => nudgeReconnect(true);
  const onVisible = () => {
    if (document.visibilityState === 'visible') nudgeReconnect(true);
  };
  window.addEventListener('online', onOnline);
  document.addEventListener('visibilitychange', onVisible);
  const nudgeId = window.setInterval(() => nudgeReconnect(), RECONNECT_CHECK_MS);

  unsubscribers = [
    () => {
      window.removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onVisible);
      window.clearInterval(nudgeId);
      clearRejoinRetry();
    },

    /* ---------------- Bağlantı ---------------- */

    // Her connect'te (ilk bağlantı, kopup geri gelme, sayfa yenileme) oturum varsa geri dön
    gameSocket.onLifecycle('connect', () => {
      if (currentSession()) sendRejoin();
    }),

    gameSocket.onLifecycle('connect_error', () => {
      lastReconnectActivity = Date.now();
    }),

    gameSocket.onLifecycle('disconnect', (reason) => {
      lastReconnectActivity = Date.now();
      // Kopan bağlantıyla gönderilen istekler (cevap, host aksiyonu) yanıtsız kalır;
      // durumun doğrusunu player:rejoined getirecek. Katılma isteği kendi süresiyle düşer.
      if (pendingAction !== 'join') settlePending();
      clearRejoinRetry();
      if (!currentSession()) return;
      // Sunucu bu bağlantıyı kendisi kapattıysa aynı oyuncu başka sekmede/cihazda bağlandı.
      // Otomatik geri dönmeyiz, yoksa iki sekme birbirini sürekli düşürür.
      if (reason === 'io server disconnect') store().setReplaced();
      else store().setReconnecting();
    }),

    reconnectSocket.on(SOCKET_EVENTS.PLAYER_REJOINED, (payload) => {
      const session = currentSession();
      settlePending('rejoin');
      if (!session) return; // oyuncu bu arada "oyundan çık" dedi
      resumeSession = null;
      store().applyRejoined(payload, session.reconnectToken);
      savePlayerSession({ pin: payload.pin, reconnectToken: session.reconnectToken });
    }),

    reconnectSocket.on(SOCKET_EVENTS.ROOM_CLOSED, (payload) => {
      if (store().pin === payload.pin) {
        settlePending();
        forgetSession();
        store().closeRoom(payload.reason);
      }
      if (import.meta.env.DEV) store().setTestRoomClosed(payload.pin);
    }),

    /* ---------------- Lobi ---------------- */

    gameSocket.on(SOCKET_EVENTS.PLAYER_JOINED, (payload) => {
      settlePending('join');
      store().setJoined(payload);
      savePlayerSession({ pin: payload.pin, reconnectToken: payload.reconnectToken });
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
        case 'rejoin':
          handleRejoinError(payload);
          break;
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

/**
 * Sayfa açılışında çağrılır: localStorage'da oturum varsa "Yeniden bağlanılıyor…" gösterip
 * odaya geri döner. Bu sekme zaten oyundaysa (sayfa içi gezinme) bir şey yapmaz.
 */
export function resumePlayerSession() {
  if (resumeSession || store().pin || store().phase !== 'IDLE') return;
  const saved = loadPlayerSession();
  if (!saved) return;
  resumeSession = saved;
  store().setReconnecting();
  ensurePlayerSocket();
  if (gameSocket.isConnected()) sendRejoin();
  // Bağlı değilse 'connect' dinleyicisi rejoin'i gönderecek
}

/** Başka sekmeye geçmiş oturumu bu sekmeye geri al */
export function continueInThisTab() {
  if (!currentSession()) return;
  store().setReconnecting();
  if (gameSocket.isConnected()) sendRejoin();
  else gameSocket.connect();
}

/** "Yeni oyuna katıl" / "Bu oyundan çık": kayıtlı oturumu sil, giriş formuna dön */
export function leaveGame() {
  if (pendingAction === 'rejoin' || pendingAction === 'submitAnswer') settlePending();
  forgetSession();
  store().leaveGame();
}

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
  // Kopukken gönderilen emit tamponlanıp yeni bağlantıda, rejoin'den önce gider ve reddedilir
  if (store().connection !== 'online' || !gameSocket.isConnected()) return;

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
    // Bellekteki oturum yeni modüle geçmez; HMR sonrası geri dönebilmek için store'da kalır
  });
}

// HMR ile modül yeniden yüklendiğinde oyun sürüyorsa dinleyicileri hemen geri kur
if (import.meta.hot && store().pin) ensurePlayerSocket();
