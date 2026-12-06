import type {
  AnswerReceivedPayload,
  GameFinishedPayload,
  HostCreateRoomPayload,
  HostRoomActionPayload,
  PlayerAnswerAckPayload,
  PlayerJoinedPayload,
  PlayerJoinRoomPayload,
  PlayerQuestionResultPayload,
  PlayerRejoinedPayload,
  PlayerRejoinRoomPayload,
  PlayerSubmitAnswerPayload,
  QuestionEndedPayload,
  QuestionStartedPayload,
  RoomClosedPayload,
  RoomCreatedPayload,
  RoomErrorPayload,
  RoomPlayersUpdatedPayload,
} from '@/shared/contracts';
import { SOCKET_EVENTS } from '@/shared/contracts';

export interface ServerToClientEvents {
  [SOCKET_EVENTS.ROOM_CREATED]: (payload: RoomCreatedPayload) => void;
  [SOCKET_EVENTS.PLAYER_JOINED]: (payload: PlayerJoinedPayload) => void;
  [SOCKET_EVENTS.ROOM_PLAYERS_UPDATED]: (payload: RoomPlayersUpdatedPayload) => void;
  [SOCKET_EVENTS.GAME_QUESTION_STARTED]: (payload: QuestionStartedPayload) => void;
  [SOCKET_EVENTS.GAME_ANSWER_RECEIVED]: (payload: AnswerReceivedPayload) => void;
  [SOCKET_EVENTS.PLAYER_ANSWER_ACK]: (payload: PlayerAnswerAckPayload) => void;
  [SOCKET_EVENTS.GAME_QUESTION_ENDED]: (payload: QuestionEndedPayload) => void;
  [SOCKET_EVENTS.PLAYER_QUESTION_RESULT]: (payload: PlayerQuestionResultPayload) => void;
  [SOCKET_EVENTS.GAME_FINISHED]: (payload: GameFinishedPayload) => void;
  [SOCKET_EVENTS.ROOM_ERROR]: (payload: RoomErrorPayload) => void;
  [SOCKET_EVENTS.PLAYER_REJOINED]: (payload: PlayerRejoinedPayload) => void;
  [SOCKET_EVENTS.ROOM_CLOSED]: (payload: RoomClosedPayload) => void;
}

export interface ClientToServerEvents {
  [SOCKET_EVENTS.HOST_CREATE_ROOM]: (payload: HostCreateRoomPayload) => void;
  [SOCKET_EVENTS.HOST_START_GAME]: (payload: HostRoomActionPayload) => void;
  [SOCKET_EVENTS.HOST_NEXT_QUESTION]: (payload: HostRoomActionPayload) => void;
  [SOCKET_EVENTS.HOST_END_QUESTION]: (payload: HostRoomActionPayload) => void;
  [SOCKET_EVENTS.PLAYER_JOIN_ROOM]: (payload: PlayerJoinRoomPayload) => void;
  [SOCKET_EVENTS.PLAYER_SUBMIT_ANSWER]: (payload: PlayerSubmitAnswerPayload) => void;
  [SOCKET_EVENTS.PLAYER_REJOIN_ROOM]: (payload: PlayerRejoinRoomPayload) => void;
}

export type SocketLifecycleEvent = 'connect' | 'disconnect' | 'connect_error';

/**
 * Gerçek Socket.IO istemcisi ile Mock istemcinin paylaştığı ortak arayüz.
 * UI ve Store katmanı yalnızca bu arayüzü tanır; sunucu adresi değiştiğinde
 * hiçbir bileşende değişiklik gerekmez.
 */
export interface IGameSocket {
  connect(): void;
  disconnect(): void;
  isConnected(): boolean;
  emit<E extends keyof ClientToServerEvents>(
    event: E,
    payload: Parameters<ClientToServerEvents[E]>[0],
  ): void;
  on<E extends keyof ServerToClientEvents>(
    event: E,
    handler: ServerToClientEvents[E],
  ): () => void;
  onLifecycle(
    event: SocketLifecycleEvent,
    handler: (detail?: unknown) => void,
  ): () => void;
}
