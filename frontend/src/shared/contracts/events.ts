/**
 * Backend (python-socketio) ile birebir aynı olan Socket.IO event isimleri.
 * Kaynak doküman: docs/contract.md
 */
export const SOCKET_EVENTS = {
  // Client -> Server
  HOST_CREATE_ROOM: 'host:create_room',
  HOST_START_GAME: 'host:start_game',
  HOST_NEXT_QUESTION: 'host:next_question',
  HOST_END_QUESTION: 'host:end_question',
  PLAYER_JOIN_ROOM: 'player:join_room',
  PLAYER_SUBMIT_ANSWER: 'player:submit_answer',
  PLAYER_REJOIN_ROOM: 'player:rejoin_room',

  // Server -> Client
  ROOM_CREATED: 'room:created',
  PLAYER_JOINED: 'player:joined',
  ROOM_PLAYERS_UPDATED: 'room:players_updated',
  GAME_QUESTION_STARTED: 'game:question_started',
  GAME_ANSWER_RECEIVED: 'game:answer_received',
  PLAYER_ANSWER_ACK: 'player:answer_ack',
  GAME_QUESTION_ENDED: 'game:question_ended',
  PLAYER_QUESTION_RESULT: 'player:question_result',
  GAME_FINISHED: 'game:finished',
  ROOM_ERROR: 'room:error',
  PLAYER_REJOINED: 'player:rejoined',
  ROOM_CLOSED: 'room:closed',
  ROOM_HOST_STATUS: 'room:host_status',
} as const;

export type SocketEventName = (typeof SOCKET_EVENTS)[keyof typeof SOCKET_EVENTS];
