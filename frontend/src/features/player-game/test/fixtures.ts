import type {
  PlayerRejoinedPayload,
  QuestionStartedPayload,
} from '@/shared/contracts';

/** Testlerde kullanılan örnek soru: doğru cevap B ("200") */
export const QUESTION: QuestionStartedPayload = {
  questionIndex: 1,
  totalQuestions: 3,
  text: "HTTP'de başarılı yanıt kodu hangisidir?",
  options: [
    { id: 'A', text: '404' },
    { id: 'B', text: '200' },
    { id: 'C', text: '500' },
    { id: 'D', text: '301' },
  ],
  durationSec: 15,
  startedAt: 0,
};

const BASE = {
  pin: '482910',
  playerId: 'player_a1b2c3d4',
  nickname: 'Selim',
  quizTitle: 'HSD SDU Web & Cloud Quiz',
  score: 880,
  streak: 0,
  rank: 2,
  hostConnected: true,
  serverTime: 1764860000000,
};

type ResultOverrides = Partial<Extract<PlayerRejoinedPayload, { phase: 'QUESTION_RESULT' }>>;

/** player:rejoined, QUESTION_RESULT fazı. Varsayılan: A'yı seçti, yanlış. */
export function rejoinedResult(overrides: ResultOverrides = {}): PlayerRejoinedPayload {
  return {
    ...BASE,
    phase: 'QUESTION_RESULT',
    question: QUESTION,
    hasAnswered: true,
    answeredOptionId: 'A',
    questionEnded: {
      questionIndex: QUESTION.questionIndex,
      correctOptionId: 'B',
      optionCounts: { A: 1, B: 1, C: 0, D: 0 },
      leaderboard: [],
    },
    myResult: { isCorrect: false, earnedPoints: 0, totalScore: 880, rank: 2, streak: 0 },
    ...overrides,
  };
}

/** player:rejoined, QUESTION_ACTIVE fazı. Varsayılan: henüz cevaplamadı. */
export function rejoinedQuestion(
  overrides: Partial<Extract<PlayerRejoinedPayload, { phase: 'QUESTION_ACTIVE' }>> = {},
): PlayerRejoinedPayload {
  return {
    ...BASE,
    phase: 'QUESTION_ACTIVE',
    question: { ...QUESTION, remainingMs: 10000 },
    hasAnswered: false,
    answeredOptionId: null,
    ...overrides,
  };
}

/** player:rejoined, diğer fazlar */
export function rejoinedLobby(hostConnected = true): PlayerRejoinedPayload {
  return { ...BASE, rank: null, hostConnected, phase: 'LOBBY', players: [] };
}

export function rejoinedFinished(hostConnected = true): PlayerRejoinedPayload {
  const me = { id: BASE.playerId, nickname: BASE.nickname, score: 880, streak: 0 };
  return {
    ...BASE,
    hostConnected,
    phase: 'GAME_OVER',
    finished: { podium: [me], leaderboard: [me] },
  };
}

export const TOKEN = 'test-reconnect-token';
