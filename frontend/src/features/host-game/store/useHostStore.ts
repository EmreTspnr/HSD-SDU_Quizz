import { create } from 'zustand';
import type {
  AnswerReceivedPayload,
  GameFinishedPayload,
  GamePhase,
  Player,
  QuestionEndedPayload,
  QuestionStartedPayload,
  RoomCreatedPayload,
} from '@/shared/contracts';

interface HostGameState {
  pin: string | null;
  quizId: string | null;
  quizTitle: string;
  totalQuestions: number;
  phase: GamePhase;
  players: Player[];
  currentQuestion: QuestionStartedPayload | null;
  questionReceivedAt: number | null;
  answeredCount: number;
  totalPlayers: number;
  questionResult: QuestionEndedPayload | null;
  finalResult: GameFinishedPayload | null;
  isBusy: boolean;
  error: string | null;

  setBusy: (busy: boolean) => void;
  setError: (message: string | null) => void;
  setRoomCreated: (payload: RoomCreatedPayload) => void;
  setPlayers: (pin: string, players: Player[]) => void;
  startQuestion: (payload: QuestionStartedPayload) => void;
  setAnswerProgress: (payload: AnswerReceivedPayload) => void;
  endQuestion: (payload: QuestionEndedPayload) => void;
  finishGame: (payload: GameFinishedPayload) => void;
  reset: () => void;
}

const INITIAL_STATE = {
  pin: null,
  quizId: null,
  quizTitle: '',
  totalQuestions: 0,
  phase: 'IDLE' as GamePhase,
  players: [] as Player[],
  currentQuestion: null as QuestionStartedPayload | null,
  questionReceivedAt: null as number | null,
  answeredCount: 0,
  totalPlayers: 0,
  questionResult: null as QuestionEndedPayload | null,
  finalResult: null as GameFinishedPayload | null,
  isBusy: false,
  error: null as string | null,
};

/**
 * [FE 1] Host ekranı state yönetimi (LOBBY -> QUESTION_ACTIVE -> QUESTION_RESULT -> GAME_OVER)
 */
export const useHostStore = create<HostGameState>((set) => ({
  ...INITIAL_STATE,

  setBusy: (isBusy) => set({ isBusy }),
  setError: (error) => set({ error, isBusy: false }),

  setRoomCreated: (payload) =>
    set({
      ...INITIAL_STATE,
      pin: payload.pin,
      quizId: payload.quizId,
      quizTitle: payload.quizTitle,
      totalQuestions: payload.totalQuestions,
      phase: 'LOBBY',
    }),

  setPlayers: (pin, players) =>
    set((state) => {
      if (state.pin !== pin) return state;
      return {
        players,
        totalPlayers: players.length,
      };
    }),

  startQuestion: (payload) =>
    set((state) => ({
      phase: 'QUESTION_ACTIVE',
      currentQuestion: payload,
      questionReceivedAt: Date.now(),
      answeredCount: 0,
      totalPlayers: state.players.length,
      questionResult: null,
      isBusy: false,
      error: null,
    })),

  setAnswerProgress: (payload) =>
    set((state) => {
      if (state.phase !== 'QUESTION_ACTIVE') return state;
      return {
        answeredCount: payload.answeredCount,
        totalPlayers: payload.totalPlayers,
      };
    }),

  endQuestion: (payload) =>
    set({
      phase: 'QUESTION_RESULT',
      questionResult: payload,
      players: payload.leaderboard,
      isBusy: false,
      error: null,
    }),

  finishGame: (payload) =>
    set({
      phase: 'GAME_OVER',
      finalResult: payload,
      players: payload.leaderboard,
      isBusy: false,
      error: null,
    }),

  reset: () => set({ ...INITIAL_STATE }),
}));
