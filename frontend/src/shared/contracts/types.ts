export type OptionId = 'A' | 'B' | 'C' | 'D';

export type GamePhase =
  | 'IDLE'
  | 'LOBBY'
  | 'QUESTION_ACTIVE'
  | 'QUESTION_RESULT'
  | 'LEADERBOARD'
  | 'GAME_OVER';

export interface QuestionOption {
  id: OptionId;
  text: string;
}

/** REST API ve Quiz Builder'da kullanılan tam soru modeli */
export interface QuizQuestion {
  id: string;
  text: string;
  durationSec: number;
  points: number;
  options: QuestionOption[];
  correctOptionId: OptionId;
}

export interface Quiz {
  id: string;
  title: string;
  description: string;
  createdAt: string;
  questions: QuizQuestion[];
}

export interface QuizSummary {
  id: string;
  title: string;
  description: string;
  questionCount: number;
}

export interface HealthResponse {
  status: string;
}

export interface QuizCreateInput {
  title: string;
  description: string;
  questions: Array<Omit<QuizQuestion, 'id'> & { id?: string }>;
}

export interface Player {
  id: string;
  nickname: string;
  score: number;
  streak: number;
}

/* ==================== Client -> Server Payloads ==================== */

export interface HostCreateRoomPayload {
  quizId: string;
}

export interface HostRoomActionPayload {
  pin: string;
}

export interface PlayerJoinRoomPayload {
  pin: string;
  nickname: string;
}

export interface PlayerSubmitAnswerPayload {
  pin: string;
  questionIndex: number;
  optionId: OptionId;
}

/* ==================== Server -> Client Payloads ==================== */

export interface RoomCreatedPayload {
  pin: string;
  quizId: string;
  quizTitle: string;
  totalQuestions: number;
}

export interface PlayerJoinedPayload {
  pin: string;
  playerId: string;
  nickname: string;
  quizTitle: string;
}

export interface RoomPlayersUpdatedPayload {
  pin: string;
  players: Player[];
}

/** Aktif soru yayınında correctOptionId kesinlikle yer almaz */
export interface QuestionStartedPayload {
  questionIndex: number;
  totalQuestions: number;
  text: string;
  options: QuestionOption[];
  durationSec: number;
  startedAt: number;
}

export interface AnswerReceivedPayload {
  answeredCount: number;
  totalPlayers: number;
}

export interface PlayerAnswerAckPayload {
  questionIndex: number;
  optionId: OptionId;
}

export interface QuestionEndedPayload {
  questionIndex: number;
  correctOptionId: OptionId;
  optionCounts: Record<string, number>;
  leaderboard: Player[];
}

export interface PlayerQuestionResultPayload {
  isCorrect: boolean;
  earnedPoints: number;
  totalScore: number;
  rank: number;
  streak: number;
}

export interface GameFinishedPayload {
  podium: Player[];
  leaderboard: Player[];
}

export interface RoomErrorPayload {
  code:
    | 'INVALID_NICKNAME'
    | 'QUIZ_NOT_FOUND'
    | 'ROOM_NOT_FOUND'
    | 'GAME_ALREADY_STARTED'
    | 'NICKNAME_TAKEN'
    | 'INVALID_ANSWER'
    | 'UNAUTHORIZED_HOST'
    | 'SERVER_ERROR';
  message: string;
}
