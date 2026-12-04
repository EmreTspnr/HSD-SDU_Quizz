import { create } from 'zustand';
import type {
  GamePhase,
  OptionId,
  PlayerQuestionResultPayload,
  QuestionStartedPayload,
} from '@/shared/contracts';

interface PlayerGameState {
  pin: string | null;
  playerId: string | null;
  nickname: string;
  phase: GamePhase;
  currentQuestion: QuestionStartedPayload | null;
  selectedOption: OptionId | null;
  lastResult: PlayerQuestionResultPayload | null;
  reset: () => void;
}

/**
 * [FE 2] Oyuncu ekranı state yönetimi iskeleti
 * TODO [FE 2]: Socket eventlerine göre action'ları ekleyin.
 */
export const usePlayerStore = create<PlayerGameState>((set) => ({
  pin: null,
  playerId: null,
  nickname: '',
  phase: 'IDLE',
  currentQuestion: null,
  selectedOption: null,
  lastResult: null,
  reset: () =>
    set({
      pin: null,
      playerId: null,
      nickname: '',
      phase: 'IDLE',
      currentQuestion: null,
      selectedOption: null,
      lastResult: null,
    }),
}));
