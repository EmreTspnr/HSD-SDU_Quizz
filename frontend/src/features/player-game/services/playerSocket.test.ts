import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { usePlayerStore } from '../store/usePlayerStore';
import { rejoinedLobby } from '../test/fixtures';

// Ortak socket servisinin yerine, olayları elle tetikleyebildiğimiz sahte bir socket
const fake = vi.hoisted(() => {
  const handlers = new Map<string, Set<(payload: unknown) => void>>();
  const lifecycle = new Map<string, Set<(detail?: unknown) => void>>();
  const subscribe = <T>(map: Map<string, Set<T>>, event: string, handler: T) => {
    if (!map.has(event)) map.set(event, new Set());
    map.get(event)!.add(handler);
    return () => map.get(event)?.delete(handler);
  };
  return {
    handlers,
    lifecycle,
    gameSocket: {
      connect: () => {},
      disconnect: () => {},
      isConnected: () => true,
      emit: () => {},
      on: (event: string, handler: (payload: unknown) => void) =>
        subscribe(handlers, event, handler),
      onLifecycle: (event: string, handler: (detail?: unknown) => void) =>
        subscribe(lifecycle, event, handler),
    },
    /** Sunucudan event gelmiş gibi dinleyicileri çağırır */
    serverEmit(event: string, payload: unknown) {
      handlers.get(event)?.forEach((handler) => handler(payload));
    },
  };
});

vi.mock('@/services/socket', () => ({ gameSocket: fake.gameSocket }));

const { joinRoom } = await import('./playerSocket');
const store = usePlayerStore.getState;

describe('playerSocket: room:host_status', () => {
  beforeEach(() => {
    window.localStorage.clear();
    store().reset();
    // Dinleyicileri kurar (ilk aksiyonda bir kez) ve oyuncuyu odaya sokar
    joinRoom('482910', 'Selim');
    fake.serverEmit('player:joined', {
      pin: '482910',
      playerId: 'player_a1b2c3d4',
      nickname: 'Selim',
      quizTitle: 'Quiz',
      reconnectToken: 'token',
    });
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it('oyuncunun odası için host durumunu günceller', () => {
    expect(store().hostConnected).toBe(true);

    fake.serverEmit('room:host_status', { pin: '482910', connected: false });
    expect(store().hostConnected).toBe(false);

    fake.serverEmit('room:host_status', { pin: '482910', connected: true });
    expect(store().hostConnected).toBe(true);
  });

  it('başka bir odanın host durumunu yok sayar', () => {
    fake.serverEmit('room:host_status', { pin: '111111', connected: false });
    expect(store().hostConnected).toBe(true);
  });

  it('player:rejoined ile gelen hostConnected başlangıç durumunu belirler', () => {
    fake.serverEmit('player:rejoined', rejoinedLobby(false));
    expect(store().hostConnected).toBe(false);
  });
});
