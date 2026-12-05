import { create } from 'zustand';
import type {
  AnswerReceivedPayload,
  GameFinishedPayload,
  GamePhase,
  OptionId,
  PlayerAnswerAckPayload,
  PlayerJoinedPayload,
  PlayerQuestionResultPayload,
  QuestionEndedPayload,
  QuestionStartedPayload,
  RoomCreatedPayload,
} from '@/shared/contracts';

export type JoinStatus = 'idle' | 'joining';

/**
 * idle: henüz cevap yok · sending: gönderildi, onay bekleniyor
 * answered: sunucu onayladı (player:answer_ack) · rejected: sunucu reddetti (room:error)
 */
export type AnswerStatus = 'idle' | 'sending' | 'answered' | 'rejected';

/** Sadece geliştirme modundaki "Test odası" aracı için host tarafı durumu */
export interface DevTestRoomState {
  status: 'idle' | 'creating' | 'lobby' | 'question' | 'result' | 'finished';
  pin: string | null;
  quizTitle: string | null;
  totalQuestions: number;
  questionIndex: number;
  playerCount: number;
  answeredCount: number;
  busy: boolean;
  error: string | null;
}

interface PlayerGameState {
  pin: string | null;
  playerId: string | null;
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

  devTestRoom: DevTestRoomState;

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
  /** Oyun bitince formu yeniden göster; dev test odası korunur */
  leaveGame: () => void;

  startCreatingTestRoom: () => void;
  setTestRoomCreated: (payload: RoomCreatedPayload) => void;
  setTestRoomBusy: () => void;
  setTestRoomPlayerCount: (pin: string, count: number) => void;
  setTestRoomQuestionStarted: (payload: QuestionStartedPayload) => void;
  setTestRoomAnswers: (payload: AnswerReceivedPayload) => void;
  setTestRoomQuestionEnded: () => void;
  setTestRoomFinished: () => void;
  setTestRoomError: (message: string) => void;

  reset: () => void;
}

const IDLE_DEV_TEST_ROOM: DevTestRoomState = {
  status: 'idle',
  pin: null,
  quizTitle: null,
  totalQuestions: 0,
  questionIndex: -1,
  playerCount: 0,
  answeredCount: 0,
  busy: false,
  error: null,
};

const INITIAL_GAME_STATE = {
  pin: null,
  playerId: null,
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
};

/**
 * Oyuncu ekranının tek state kaynağı.
 * Socket dinleyicileri burada değil, services/playerSocket.ts içinde tek sefer kurulur
 * ve yalnızca aşağıdaki action'ları çağırır.
 */
export const usePlayerStore = create<PlayerGameState>((set, get) => {
  const updateDevRoom = (patch: Partial<DevTestRoomState>) =>
    set((state) => ({ devTestRoom: { ...state.devTestRoom, ...patch } }));

  return {
    ...INITIAL_GAME_STATE,
    devTestRoom: IDLE_DEV_TEST_ROOM,

    /* ---------------- Lobi ---------------- */

    startJoining: () => set({ joinStatus: 'joining', joinError: null }),

    setJoined: ({ pin, playerId, nickname, quizTitle }) =>
      set({
        pin,
        playerId,
        nickname,
        quizTitle,
        phase: 'LOBBY',
        joinStatus: 'idle',
        joinError: null,
      }),

    setPlayerCount: (pin, count) => {
      // Aynı socket başka bir odanın güncellemesini alırsa (ör. dev test odası) yok say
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

    /* ---------------- Dev test odası (host tarafı) ---------------- */

    startCreatingTestRoom: () =>
      set({ devTestRoom: { ...IDLE_DEV_TEST_ROOM, status: 'creating' } }),

    setTestRoomCreated: ({ pin, quizTitle, totalQuestions }) =>
      set({
        devTestRoom: { ...IDLE_DEV_TEST_ROOM, status: 'lobby', pin, quizTitle, totalQuestions },
      }),

    setTestRoomBusy: () => updateDevRoom({ busy: true, error: null }),

    setTestRoomPlayerCount: (pin, count) => {
      if (get().devTestRoom.pin !== pin) return;
      updateDevRoom({ playerCount: count });
    },

    setTestRoomQuestionStarted: ({ questionIndex, totalQuestions }) =>
      updateDevRoom({
        status: 'question',
        questionIndex,
        totalQuestions,
        answeredCount: 0,
        busy: false,
      }),

    setTestRoomAnswers: ({ answeredCount, totalPlayers }) =>
      updateDevRoom({ answeredCount, playerCount: totalPlayers }),

    setTestRoomQuestionEnded: () => updateDevRoom({ status: 'result', busy: false }),

    setTestRoomFinished: () => updateDevRoom({ status: 'finished', busy: false }),

    setTestRoomError: (message) =>
      set((state) => ({
        devTestRoom: {
          ...state.devTestRoom,
          status: state.devTestRoom.status === 'creating' ? 'idle' : state.devTestRoom.status,
          busy: false,
          error: message,
        },
      })),

    reset: () => set({ ...INITIAL_GAME_STATE, devTestRoom: IDLE_DEV_TEST_ROOM }),
  };
});
