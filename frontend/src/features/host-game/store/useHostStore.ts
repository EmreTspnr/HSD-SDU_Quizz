import { create } from 'zustand';
import type { GamePhase, Player, QuestionStartedPayload } from '@/shared/contracts';

interface HostGameState {
  pin: string | null;
  phase: GamePhase;
  players: Player[];
  currentQuestion: QuestionStartedPayload | null;
  reset: () => void;
}

/**
 * [FE 1] Host ekranı state yönetimi iskeleti
 * TODO [FE 1]: Socket eventlerine göre action'ları (setRoom, setPlayers, setQuestion vb.) ekleyin.
 */
export const useHostStore = create<HostGameState>((set) => ({
  pin: null,
  phase: 'IDLE',
  players: [],
  currentQuestion: null,
  reset: () =>
    set({
      pin: null,
      phase: 'IDLE',
      players: [],
      currentQuestion: null,
    }),
}));
