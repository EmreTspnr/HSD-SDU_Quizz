import { create } from 'zustand';
import type {
  GamePhase,
  OptionId,
  PlayerJoinedPayload,
  PlayerQuestionResultPayload,
  QuestionStartedPayload,
  RoomCreatedPayload,
} from '@/shared/contracts';

export type JoinStatus = 'idle' | 'joining';

/** Sadece geliştirme modundaki "Test odası aç" aracı için */
export interface DevTestRoomState {
  status: 'idle' | 'creating' | 'ready';
  pin: string | null;
  quizTitle: string | null;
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
  selectedOption: OptionId | null;
  lastResult: PlayerQuestionResultPayload | null;
  devTestRoom: DevTestRoomState;

  /* Socket katmanının (services/playerSocket.ts) çağırdığı action'lar */
  startJoining: () => void;
  setJoined: (payload: PlayerJoinedPayload) => void;
  setPlayerCount: (pin: string, count: number) => void;
  setJoinError: (message: string) => void;
  clearJoinError: () => void;
  startCreatingTestRoom: () => void;
  setTestRoomCreated: (payload: RoomCreatedPayload) => void;
  setTestRoomError: (message: string) => void;
  reset: () => void;
}

const IDLE_DEV_TEST_ROOM: DevTestRoomState = {
  status: 'idle',
  pin: null,
  quizTitle: null,
  error: null,
};

const INITIAL_STATE = {
  pin: null,
  playerId: null,
  nickname: '',
  quizTitle: null,
  playerCount: 0,
  phase: 'IDLE' as GamePhase,
  joinStatus: 'idle' as JoinStatus,
  joinError: null,
  currentQuestion: null,
  selectedOption: null,
  lastResult: null,
  devTestRoom: IDLE_DEV_TEST_ROOM,
};

/**
 * Oyuncu ekranının tek state kaynağı.
 * Socket dinleyicileri burada değil, services/playerSocket.ts içinde tek sefer kurulur
 * ve yalnızca aşağıdaki action'ları çağırır.
 */
export const usePlayerStore = create<PlayerGameState>((set, get) => ({
  ...INITIAL_STATE,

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

  startCreatingTestRoom: () =>
    set({ devTestRoom: { ...IDLE_DEV_TEST_ROOM, status: 'creating' } }),

  setTestRoomCreated: ({ pin, quizTitle }) =>
    set({ devTestRoom: { status: 'ready', pin, quizTitle, error: null } }),

  setTestRoomError: (message) =>
    set((state) => ({
      devTestRoom: {
        ...state.devTestRoom,
        status: state.devTestRoom.pin ? 'ready' : 'idle',
        error: message,
      },
    })),

  reset: () => set(INITIAL_STATE),
}));
