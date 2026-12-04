import { USE_MOCK } from '@/services/api/httpClient';
import { MockGameSocketClient } from './mockSocketClient';
import { SocketIOGameClient } from './socketClient';
import type { IGameSocket } from './types';

export const gameSocket: IGameSocket = USE_MOCK
  ? new MockGameSocketClient()
  : new SocketIOGameClient();

export type { IGameSocket, ClientToServerEvents, ServerToClientEvents } from './types';
