import { create } from 'zustand';
import type {
  GameFinishedPayload,
  GamePhase,
  OptionId,
  PlayerAnswerAckPayload,
  PlayerJoinedPayload,
  PlayerQuestionResultPayload,
  PlayerRejoinedPayload,
  QuestionEndedPayload,
  QuestionStartedPayload,
  RoomClosedPayload,
} from '@/shared/contracts';

export type JoinStatus = 'idle' | 'joining';

/**
 * idle: henüz cevap yok · sending: gönderildi, onay bekleniyor
 * answered: sunucu onayladı (player:answer_ack) · rejected: sunucu reddetti (room:error)
 * unknown: soru sonucuna yeniden bağlanarak dönüldü; backend cevap verilip
 *          verilmediğini söylemediği için yanlış/cevapsız ayrımı yapılamaz
 */
export type AnswerStatus = 'idle' | 'sending' | 'answered' | 'rejected' | 'unknown';

/**
 * online: bağlı ve odada · reconnecting: koptu ya da sayfa yenilendi, player:rejoined bekleniyor
 * replaced: aynı oyuncu başka bir sekmede/cihazda bağlandı, sunucu bu bağlantıyı kapattı
 */
export type ConnectionStatus = 'online' | 'reconnecting' | 'replaced';

interface PlayerGameState {
  pin: string | null;
  /** Oyuncuya özel kalıcı kimlik (player_...). "sen" eşleştirmesi bununla yapılır. */
  playerId: string | null;
  /** Bu sekmenin oturumu. localStorage'daki kopya sadece sayfa açılışında okunur. */
  reconnectToken: string | null;
  nickname: string;
  quizTitle: string | null;
  playerCount: number;
  phase: GamePhase;
  joinStatus: JoinStatus;
  joinError: string | null;

  currentQuestion: QuestionStartedPayload | null;
  /**
   * Sorunun bu cihaza ulaştığı an (Date.now()). Geri sayım sunucunun `startedAt`'i
   * yerine bununla yapılır: telefon saati sunucudan saparsa süre yanlış görünmesin.
   */
  questionReceivedAt: number | null;
  selectedOption: OptionId | null;
  answerStatus: AnswerStatus;
  correctOptionId: OptionId | null;
  lastResult: PlayerQuestionResultPayload | null;
  finalResult: GameFinishedPayload | null;
  /** Oyun sırasında gelen room:error mesajı (ör. "Süre doldu.") */
  gameError: string | null;

  connection: ConnectionStatus;
  /** room:closed geldiyse sebebi; "Oyun sona erdi" ekranını açar */
  closedReason: RoomClosedPayload['reason'] | null;
  /** Geri dönülemeyen oturumun PIN'i: giriş formuna hazır yazılır */
  pinSuggestion: string | null;

  /* ---- Socket katmanının (services/playerSocket.ts) çağırdığı action'lar ---- */
  startJoining: () => void;
  setJoined: (payload: PlayerJoinedPayload) => void;
  setPlayerCount: (pin: string, count: number) => void;
  setJoinError: (message: string) => void;
  clearJoinError: () => void;

  startQuestion: (payload: QuestionStartedPayload) => void;
  startSubmitting: (optionId: OptionId) => void;
  setAnswerAck: (payload: PlayerAnswerAckPayload) => void;
  setAnswerRejected: (message: string) => void;
  endQuestion: (payload: QuestionEndedPayload) => void;
  setQuestionResult: (payload: PlayerQuestionResultPayload) => void;
  finishGame: (payload: GameFinishedPayload) => void;
  setGameError: (message: string) => void;
  /** Oyun bitince formu yeniden göster */
  leaveGame: () => void;

  setReconnecting: () => void;
  setReplaced: () => void;
  applyRejoined: (payload: PlayerRejoinedPayload, reconnectToken: string) => void;
  /** Oturuma geri dönülemedi (INVALID_TOKEN / ROOM_NOT_FOUND): giriş formuna dön */
  setRejoinFailed: (message: string, pinSuggestion: string | null) => void;
  /** Oyun ekranında kalırken kaydı bırak (ör. biten oyunun odası silinmiş) */
  dropSession: () => void;
  closeRoom: (reason: RoomClosedPayload['reason']) => void;
  consumePinSuggestion: () => void;

  reset: () => void;
}

const INITIAL_GAME_STATE = {
  pin: null,
  playerId: null,
  reconnectToken: null,
  nickname: '',
  quizTitle: null,
  playerCount: 0,
  phase: 'IDLE' as GamePhase,
  joinStatus: 'idle' as JoinStatus,
  joinError: null,
  currentQuestion: null,
  questionReceivedAt: null,
  selectedOption: null,
  answerStatus: 'idle' as AnswerStatus,
  correctOptionId: null,
  lastResult: null,
  finalResult: null,
  gameError: null,
  connection: 'online' as ConnectionStatus,
  closedReason: null,
  pinSuggestion: null,
};

/** Soruya ait alanların sıfır hali (yeni soru, lobi, final) */
const NO_QUESTION_STATE = {
  currentQuestion: null,
  questionReceivedAt: null,
  selectedOption: null,
  answerStatus: 'idle' as AnswerStatus,
  correctOptionId: null,
  lastResult: null,
};

/**
 * Oyuncu ekranının tek state kaynağı.
 * Socket dinleyicileri burada değil, services/playerSocket.ts içinde tek sefer kurulur
 * ve yalnızca aşağıdaki action'ları çağırır.
 */
export const usePlayerStore = create<PlayerGameState>((set, get) => {
  return {
    ...INITIAL_GAME_STATE,

    /* ---------------- Lobi ---------------- */

    startJoining: () => set({ joinStatus: 'joining', joinError: null }),

    setJoined: ({ pin, playerId, nickname, quizTitle, reconnectToken }) =>
      set({
        pin,
        playerId,
        reconnectToken,
        nickname,
        quizTitle,
        phase: 'LOBBY',
        joinStatus: 'idle',
        joinError: null,
        connection: 'online',
        closedReason: null,
        pinSuggestion: null,
      }),

    setPlayerCount: (pin, count) => {
      // Aynı socket başka bir odanın güncellemesini alırsa (ör. aynı sekmede host olunduysa) yok say
      if (get().pin !== pin) return;
      set({ playerCount: count });
    },

    setJoinError: (message) => set({ joinStatus: 'idle', joinError: message }),

    clearJoinError: () => set({ joinError: null }),

    /* ---------------- Oyun ---------------- */

    startQuestion: (payload) =>
      set({
        phase: 'QUESTION_ACTIVE',
        currentQuestion: payload,
        questionReceivedAt: Date.now(),
        selectedOption: null,
        answerStatus: 'idle',
        correctOptionId: null,
        lastResult: null,
        gameError: null,
      }),

    startSubmitting: (optionId) =>
      set({ selectedOption: optionId, answerStatus: 'sending', gameError: null }),

    setAnswerAck: ({ questionIndex, optionId }) => {
      if (get().currentQuestion?.questionIndex !== questionIndex) return;
      set({ selectedOption: optionId, answerStatus: 'answered' });
    },

    setAnswerRejected: (message) => set({ answerStatus: 'rejected', gameError: message }),

    endQuestion: ({ questionIndex, correctOptionId }) => {
      if (get().currentQuestion?.questionIndex !== questionIndex) return;
      set({ phase: 'QUESTION_RESULT', correctOptionId });
    },

    // Backend bu event'i game:question_ended'dan hemen sonra yollar (questionIndex içermez)
    setQuestionResult: (payload) => set({ lastResult: payload }),

    finishGame: (payload) => set({ phase: 'GAME_OVER', finalResult: payload }),

    setGameError: (message) => set({ gameError: message }),

    leaveGame: () => set(INITIAL_GAME_STATE),

    /* ---------------- Yeniden bağlanma ---------------- */

    setReconnecting: () => set({ connection: 'reconnecting' }),

    setReplaced: () => set({ connection: 'replaced' }),

    applyRejoined: (payload, reconnectToken) => {
      const previous = get();
      const identity = {
        pin: payload.pin,
        playerId: payload.playerId,
        reconnectToken,
        nickname: payload.nickname,
        quizTitle: payload.quizTitle,
        joinStatus: 'idle' as JoinStatus,
        joinError: null,
        gameError: null,
        connection: 'online' as ConnectionStatus,
        closedReason: null,
        pinSuggestion: null,
      };

      switch (payload.phase) {
        case 'LOBBY':
          set({
            ...identity,
            ...NO_QUESTION_STATE,
            finalResult: null,
            phase: 'LOBBY',
            playerCount: payload.players.length,
          });
          return;

        case 'QUESTION_ACTIVE': {
          const { question, hasAnswered, answeredOptionId } = payload;
          // Kalan süreyi yerel saate çevir: geri sayım (TimerBar, useTimeUp) bu ana göre işler
          const elapsedMs = Math.max(0, question.durationSec * 1000 - question.remainingMs);
          set({
            ...identity,
            ...NO_QUESTION_STATE,
            finalResult: null,
            phase: 'QUESTION_ACTIVE',
            currentQuestion: question,
            questionReceivedAt: Date.now() - elapsedMs,
            selectedOption: hasAnswered ? answeredOptionId : null,
            answerStatus: hasAnswered ? 'answered' : 'idle',
          });
          return;
        }

        case 'QUESTION_RESULT': {
          const { questionEnded, myResult } = payload;
          // Soru metni/şıklar payload'da yok: aynı soruyu zaten biliyorsak koru
          const sameQuestion =
            previous.currentQuestion?.questionIndex === questionEnded.questionIndex;
          const knownStatus =
            sameQuestion && previous.answerStatus !== 'sending' ? previous.answerStatus : 'unknown';
          set({
            ...identity,
            ...NO_QUESTION_STATE,
            finalResult: null,
            phase: 'QUESTION_RESULT',
            currentQuestion: sameQuestion ? previous.currentQuestion : null,
            questionReceivedAt: sameQuestion ? previous.questionReceivedAt : null,
            selectedOption: sameQuestion ? previous.selectedOption : null,
            answerStatus: knownStatus,
            correctOptionId: questionEnded.correctOptionId,
            lastResult: myResult ?? {
              isCorrect: false,
              earnedPoints: 0,
              totalScore: payload.score,
              rank: payload.rank ?? 0,
              streak: payload.streak,
            },
          });
          return;
        }

        case 'GAME_OVER':
          set({
            ...identity,
            ...NO_QUESTION_STATE,
            phase: 'GAME_OVER',
            finalResult: payload.finished,
          });
          return;
      }
    },

    setRejoinFailed: (message, pinSuggestion) =>
      set({ ...INITIAL_GAME_STATE, joinError: message, pinSuggestion }),

    dropSession: () => set({ reconnectToken: null, connection: 'online' }),

    closeRoom: (reason) => set({ ...INITIAL_GAME_STATE, closedReason: reason }),

    consumePinSuggestion: () => set({ pinSuggestion: null }),

    reset: () => set(INITIAL_GAME_STATE),
  };
});
