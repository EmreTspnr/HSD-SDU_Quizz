import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Player } from '@/shared/contracts';
import { usePlayerStore } from '../store/usePlayerStore';
import { FinalScreen } from './FinalScreen';

vi.mock('../services/playerSocket', () => ({
  joinRoom: vi.fn(),
  resumePlayerSession: vi.fn(),
  leaveGame: vi.fn(),
  submitAnswer: vi.fn(),
  isQuestionTimeUp: vi.fn(() => false),
  continueInThisTab: vi.fn(),
}));

const PLAYERS: Player[] = [
  { id: 'player_1', nickname: 'Birinci', score: 3000, streak: 3 },
  { id: 'player_2', nickname: 'İkinci', score: 2400, streak: 2 },
  { id: 'player_3', nickname: 'Üçüncü', score: 1900, streak: 1 },
  { id: 'player_4', nickname: 'Dördüncü', score: 1100, streak: 0 },
];

function createCanvas2dStub() {
  return {
    clearRect: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    scale: vi.fn(),
    fillRect: vi.fn(),
    setTransform: vi.fn(),
    globalAlpha: 1,
    fillStyle: '',
  } as unknown as CanvasRenderingContext2D;
}

function mockMatchMedia(matches: boolean) {
  const mediaQuery = {
    matches,
    media: '(prefers-reduced-motion: reduce)',
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  } as unknown as MediaQueryList;

  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => mediaQuery),
  );

  return mediaQuery;
}

function setupPlayerFinalState(
  currentPlayer: Player,
  podium: Player[] = PLAYERS.slice(0, 3),
  leaderboard: Player[] = PLAYERS,
) {
  const store = usePlayerStore.getState();
  store.setJoined({
    pin: '482910',
    playerId: currentPlayer.id,
    nickname: currentPlayer.nickname,
    quizTitle: 'HSD Final Quiz',
    reconnectToken: 'tok_final',
  });
  store.finishGame({ podium, leaderboard });
}

describe('FinalScreen', () => {
  beforeEach(() => {
    usePlayerStore.getState().reset();
    vi.clearAllMocks();
  });

  afterEach(() => {
    usePlayerStore.getState().reset();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it.each([
    { rank: 1, player: PLAYERS[0] },
    { rank: 2, player: PLAYERS[1] },
    { rank: 3, player: PLAYERS[2] },
  ])('renders PodiumConfetti for podium rank $rank when reduced motion is off', ({ rank, player }) => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(createCanvas2dStub());
    mockMatchMedia(false);
    vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(701);
    vi.spyOn(window, 'setTimeout').mockImplementation((() => 801) as unknown as typeof window.setTimeout);

    setupPlayerFinalState(player);
    render(<FinalScreen />);

    expect(screen.getByRole('heading', { name: 'Podyumdasın!' })).toBeInTheDocument();
    expect(screen.getByText(`${rank}.`, { selector: 'p' })).toBeInTheDocument();
    expect(screen.getByTestId('podium-confetti')).toBeInTheDocument();
  });

  it('does not render PodiumConfetti or schedule confetti timers for rank 4+ non-podium player', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(createCanvas2dStub());
    mockMatchMedia(false);
    const rafSpy = vi.spyOn(window, 'requestAnimationFrame');
    const setTimeoutSpy = vi.spyOn(window, 'setTimeout');

    setupPlayerFinalState(PLAYERS[3]);
    render(<FinalScreen />);

    expect(screen.getByRole('heading', { name: 'Oyun bitti' })).toBeInTheDocument();
    expect(screen.getByText('4.', { selector: 'p' })).toBeInTheDocument();
    expect(screen.queryByTestId('podium-confetti')).not.toBeInTheDocument();
    expect(rafSpy).not.toHaveBeenCalled();
    const confettiTimers = setTimeoutSpy.mock.calls.filter(([, delay]) => Number(delay) > 0);
    expect(confettiTimers).toHaveLength(0);
  });

  it('does not render PodiumConfetti when podium is empty or playerId is unknown', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(createCanvas2dStub());
    mockMatchMedia(false);
    const rafSpy = vi.spyOn(window, 'requestAnimationFrame');

    setupPlayerFinalState(PLAYERS[0], [], PLAYERS);
    const { unmount } = render(<FinalScreen />);

    expect(screen.getByRole('heading', { name: 'Oyun bitti' })).toBeInTheDocument();
    expect(screen.queryByTestId('podium-confetti')).not.toBeInTheDocument();
    expect(rafSpy).not.toHaveBeenCalled();

    unmount();
    usePlayerStore.getState().reset();
    usePlayerStore.getState().finishGame({ podium: PLAYERS.slice(0, 3), leaderboard: PLAYERS });

    render(<FinalScreen />);
    expect(screen.getByRole('heading', { name: 'Oyun bitti' })).toBeInTheDocument();
    expect(screen.queryByTestId('podium-confetti')).not.toBeInTheDocument();
    expect(rafSpy).not.toHaveBeenCalled();
  });

  it('does not render PodiumConfetti for podium players when prefers-reduced-motion is reduce', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(createCanvas2dStub());
    mockMatchMedia(true);
    const rafSpy = vi.spyOn(window, 'requestAnimationFrame');
    const setTimeoutSpy = vi.spyOn(window, 'setTimeout');

    setupPlayerFinalState(PLAYERS[0]);
    render(<FinalScreen />);

    expect(screen.getByRole('heading', { name: 'Podyumdasın!' })).toBeInTheDocument();
    expect(screen.queryByTestId('podium-confetti')).not.toBeInTheDocument();
    expect(rafSpy).not.toHaveBeenCalled();
    const confettiTimers = setTimeoutSpy.mock.calls.filter(([, delay]) => Number(delay) > 0);
    expect(confettiTimers).toHaveLength(0);
  });

  it('cleans up rAF, setTimeout, and resize/matchMedia listeners when FinalScreen unmounts', () => {
    const ctxStub = createCanvas2dStub();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctxStub);
    const mediaQuery = mockMatchMedia(false);

    const originalSetTimeout = window.setTimeout;
    vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(901);
    vi.spyOn(window, 'setTimeout').mockImplementation(((
      handler: TimerHandler,
      timeout?: number,
      ...args: unknown[]
    ) => {
      if (Number(timeout) > 0) {
        return 902 as unknown as ReturnType<typeof setTimeout>;
      }
      return originalSetTimeout(handler, timeout, ...args);
    }) as typeof window.setTimeout);
    const cancelRafSpy = vi.spyOn(window, 'cancelAnimationFrame');
    const clearTimeoutSpy = vi.spyOn(window, 'clearTimeout');
    const removeResizeSpy = vi.spyOn(window, 'removeEventListener');

    setupPlayerFinalState(PLAYERS[0]);
    const { unmount } = render(<FinalScreen />);

    expect(screen.getByTestId('podium-confetti')).toBeInTheDocument();

    unmount();

    expect(cancelRafSpy).toHaveBeenCalledWith(901);
    expect(clearTimeoutSpy).toHaveBeenCalledWith(902);
    expect(removeResizeSpy).toHaveBeenCalledWith('resize', expect.any(Function));
    expect(mediaQuery.removeEventListener).toHaveBeenCalledWith('change', expect.any(Function));
    expect(ctxStub.clearRect).toHaveBeenCalled();
  });
});
