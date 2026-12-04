import type {
  ClientToServerEvents,
  IGameSocket,
  ServerToClientEvents,
} from './types';

type AnyHandler = (payload: unknown) => void;

/**
 * [FE 2] Backend hazır değilken (VITE_USE_MOCK=true) sahte event test etmek için iskelet.
 * TODO: İhtiyaç duyduğunuz mock senaryolarını buraya ekleyebilirsiniz.
 */
export class MockGameSocketClient implements IGameSocket {
  private connected = false;
  private listeners = new Map<string, Set<AnyHandler>>();

  connect(): void {
    this.connected = true;
  }

  disconnect(): void {
    this.connected = false;
  }

  isConnected(): boolean {
    return this.connected;
  }

  on<E extends keyof ServerToClientEvents>(
    event: E,
    handler: ServerToClientEvents[E],
  ): () => void {
    const key = String(event);
    if (!this.listeners.has(key)) this.listeners.set(key, new Set());
    this.listeners.get(key)!.add(handler as AnyHandler);
    return () => {
      this.listeners.get(key)?.delete(handler as AnyHandler);
    };
  }

  emit<E extends keyof ClientToServerEvents>(
    event: E,
    payload: Parameters<ClientToServerEvents[E]>[0],
  ): void {
    console.info('[MockSocket emit]', event, payload);
    // TODO [FE 2]: Gerekirse burada sahte sunucu yanıtı tetikleyin
  }
}
