import type {
  ClientToServerEvents,
  IGameSocket,
  ServerToClientEvents,
  SocketLifecycleEvent,
} from './types';

type AnyHandler = (payload: unknown) => void;
type LifecycleHandler = (detail?: unknown) => void;

/**
 * [FE 2] Backend hazır değilken (VITE_USE_MOCK=true) sahte event test etmek için iskelet.
 * TODO: İhtiyaç duyduğunuz mock senaryolarını buraya ekleyebilirsiniz.
 */
export class MockGameSocketClient implements IGameSocket {
  private connected = false;
  private listeners = new Map<string, Set<AnyHandler>>();
  private lifecycleListeners = new Map<SocketLifecycleEvent, Set<LifecycleHandler>>();

  connect(): void {
    if (this.connected) return;
    this.connected = true;
    this.lifecycleListeners.get('connect')?.forEach((handler) => handler());
  }

  disconnect(): void {
    if (!this.connected) return;
    this.connected = false;
    this.lifecycleListeners
      .get('disconnect')
      ?.forEach((handler) => handler('io client disconnect'));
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

  onLifecycle(
    event: SocketLifecycleEvent,
    handler: LifecycleHandler,
  ): () => void {
    if (!this.lifecycleListeners.has(event)) {
      this.lifecycleListeners.set(event, new Set());
    }
    this.lifecycleListeners.get(event)!.add(handler);
    return () => {
      this.lifecycleListeners.get(event)?.delete(handler);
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
