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

/** Bağlantısı kopan / sayfayı yenileyen oyuncu aynı oyuncu olarak geri döner */
export interface PlayerRejoinRoomPayload {
  pin: string;
  reconnectToken: string;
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
  /** Oyuncuya özel kalıcı kimlik (player_...), socket id değil */
  playerId: string;
  nickname: string;
  quizTitle: string;
  /** player:rejoin_room ile geri dönmek için saklanır */
  reconnectToken: string;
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

/** player:rejoined içindeki aktif soru: game:question_started + kalan süre */
export interface RejoinQuestionState extends QuestionStartedPayload {
  remainingMs: number;
}

interface PlayerRejoinedBase {
  pin: string;
  playerId: string;
  nickname: string;
  quizTitle: string;
  score: number;
  streak: number;
  /** LOBBY'de null */
  rank: number | null;
  /** Host şu an bağlı mı? (room:host_status ile güncellenir) */
  hostConnected: boolean;
  serverTime: number;
}

/** player:rejoined durum özeti. Hangi alanların geleceğini `phase` belirler. */
export type PlayerRejoinedPayload = PlayerRejoinedBase &
  (
    | { phase: 'LOBBY'; players: Player[] }
    | {
        phase: 'QUESTION_ACTIVE';
        question: RejoinQuestionState;
        hasAnswered: boolean;
        answeredOptionId: OptionId | null;
      }
    | {
        phase: 'QUESTION_RESULT';
        /** Biten soru (game:question_started payload'ı, remainingMs olmadan) */
        question: QuestionStartedPayload;
        hasAnswered: boolean;
        answeredOptionId: OptionId | null;
        questionEnded: QuestionEndedPayload;
        myResult: PlayerQuestionResultPayload;
      }
    | { phase: 'GAME_OVER'; finished: GameFinishedPayload }
  );

export interface RoomClosedPayload {
  pin: string;
  /** HOST_LEFT: host 120 sn dönmedi · INACTIVE: oda 2 saat hareketsiz kaldı */
  reason: 'HOST_LEFT' | 'INACTIVE';
}

/** Host koptuğunda connected:false, geri döndüğünde connected:true (tüm odaya) */
export interface RoomHostStatusPayload {
  pin: string;
  connected: boolean;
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
    | 'SERVER_ERROR'
    | 'INVALID_TOKEN';
  message: string;
}
