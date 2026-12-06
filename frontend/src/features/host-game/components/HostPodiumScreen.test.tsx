import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useHostStore } from '../store/useHostStore';
import { HostPodiumScreen } from './HostPodiumScreen';

vi.mock('../services/hostSocket', () => ({
  createHostRoom: vi.fn(),
  startHostedGame: vi.fn(),
  endCurrentQuestion: vi.fn(),
  goToNextQuestion: vi.fn(),
  resetHostedGame: vi.fn(),
}));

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

describe('HostPodiumScreen', () => {
  beforeEach(() => {
    useHostStore.getState().reset();
    vi.clearAllMocks();
  });

  afterEach(() => {
    useHostStore.getState().reset();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('renders shared PodiumConfetti without local PodiumConfetti duplication', () => {
    const sharedConfettiModules = import.meta.glob('/src/shared/ui/PodiumConfetti.tsx');
    const legacyConfettiModules = import.meta.glob(
      '/src/features/host-game/components/PodiumConfetti.tsx',
    );
    expect(Object.keys(sharedConfettiModules)).toHaveLength(1);
    expect(Object.keys(legacyConfettiModules)).toHaveLength(0);

    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(createCanvas2dStub());
    mockMatchMedia(false);
    vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(11);
    vi.spyOn(window, 'setTimeout').mockImplementation((() => 22) as unknown as typeof window.setTimeout);

    const store = useHostStore.getState();
    store.setRoomCreated({
      pin: '482910',
      quizId: 'quiz_1',
      quizTitle: 'HSD Final Quiz',
      totalQuestions: 3,
    });
    store.finishGame({
      podium: [
        { id: 'p1', nickname: 'Ada', score: 2500, streak: 3 },
        { id: 'p2', nickname: 'Selim', score: 2100, streak: 2 },
        { id: 'p3', nickname: 'Deniz', score: 1800, streak: 1 },
      ],
      leaderboard: [
        { id: 'p1', nickname: 'Ada', score: 2500, streak: 3 },
        { id: 'p2', nickname: 'Selim', score: 2100, streak: 2 },
        { id: 'p3', nickname: 'Deniz', score: 1800, streak: 1 },
        { id: 'p4', nickname: 'Can', score: 1200, streak: 0 },
      ],
    });

    render(
      <MemoryRouter>
        <HostPodiumScreen />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'Final Podyumu' })).toBeInTheDocument();
    expect(screen.getByTestId('podium-confetti')).toBeInTheDocument();
  });

  it('suppresses PodiumConfetti when prefers-reduced-motion is reduce', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(createCanvas2dStub());
    mockMatchMedia(true);

    const store = useHostStore.getState();
    store.setRoomCreated({
      pin: '482910',
      quizId: 'quiz_1',
      quizTitle: 'HSD Final Quiz',
      totalQuestions: 3,
    });
    store.finishGame({
      podium: [{ id: 'p1', nickname: 'Ada', score: 2500, streak: 3 }],
      leaderboard: [{ id: 'p1', nickname: 'Ada', score: 2500, streak: 3 }],
    });

    render(
      <MemoryRouter>
        <HostPodiumScreen />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'Final Podyumu' })).toBeInTheDocument();
    expect(screen.queryByTestId('podium-confetti')).not.toBeInTheDocument();
  });
});
