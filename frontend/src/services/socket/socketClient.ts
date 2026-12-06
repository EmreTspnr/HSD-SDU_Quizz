import { io, type Socket } from 'socket.io-client';
import { SOCKET_BASE_URL } from '@/services/api/httpClient';
import type {
  ClientToServerEvents,
  IGameSocket,
  ServerToClientEvents,
  SocketLifecycleEvent,
} from './types';

export class SocketIOGameClient implements IGameSocket {
  private socket: Socket<ServerToClientEvents, ClientToServerEvents> | null = null;

  connect(): void {
    if (this.socket) {
      if (!this.socket.active) this.socket.connect();
      return;
    }

    this.socket = io(SOCKET_BASE_URL || undefined, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
    });
  }

  disconnect(): void {
    if (!this.socket) return;
    this.socket.sendBuffer = [];
    this.socket.disconnect();
  }

  isConnected(): boolean {
    return Boolean(this.socket?.connected);
  }

  emit<E extends keyof ClientToServerEvents>(
    event: E,
    payload: Parameters<ClientToServerEvents[E]>[0],
  ): void {
    if (!this.socket || !this.socket.active) {
      this.connect();
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (this.socket as any)?.emit(event, payload);
  }

  on<E extends keyof ServerToClientEvents>(
    event: E,
    handler: ServerToClientEvents[E],
  ): () => void {
    if (!this.socket) this.connect();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const raw = this.socket as any;
    raw?.on(event, handler);
    return () => {
      raw?.off(event, handler);
    };
  }

  onLifecycle(
    event: SocketLifecycleEvent,
    handler: (detail?: unknown) => void,
  ): () => void {
    if (!this.socket) {
      this.connect();
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const raw = this.socket as any;
    raw?.on(event, handler);
    return () => {
      raw?.off(event, handler);
    };
  }
}
