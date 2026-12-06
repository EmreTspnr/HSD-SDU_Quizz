import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PodiumConfetti } from '@/shared/ui';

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

function mockMatchMedia(initialMatches: boolean) {
  let changeListeners: Array<(event: MediaQueryListEvent) => void> = [];

  const mediaQuery = {
    matches: initialMatches,
    media: '(prefers-reduced-motion: reduce)',
    onchange: null,
    addEventListener: vi.fn((event: string, cb: EventListenerOrEventListenerObject) => {
      if (event === 'change' && typeof cb === 'function') {
        changeListeners.push(cb as (event: MediaQueryListEvent) => void);
      }
    }),
    removeEventListener: vi.fn((event: string, cb: EventListenerOrEventListenerObject) => {
      if (event === 'change' && typeof cb === 'function') {
        changeListeners = changeListeners.filter((listener) => listener !== cb);
      }
    }),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  } as unknown as MediaQueryList;

  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => mediaQuery),
  );

  return {
    mediaQuery,
    triggerChange(matches: boolean) {
      for (const listener of [...changeListeners]) {
        listener({ matches, media: '(prefers-reduced-motion: reduce)' } as MediaQueryListEvent);
      }
    },
  };
}

describe('PodiumConfetti (shared/ui)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('is exported from @/shared/ui with no duplicate file in features/host-game/components', () => {
    expect(typeof PodiumConfetti).toBe('function');

    const sharedConfettiModules = import.meta.glob('/src/shared/ui/PodiumConfetti.tsx');
    const legacyConfettiModules = import.meta.glob(
      '/src/features/host-game/components/PodiumConfetti.tsx',
    );
    expect(Object.keys(sharedConfettiModules)).toHaveLength(1);
    expect(Object.keys(legacyConfettiModules)).toHaveLength(0);
  });

  it('renders canvas, schedules rAF/setTimeout, and draws particles when reduced motion is off', () => {
    const ctxStub = createCanvas2dStub();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctxStub);
    const { mediaQuery } = mockMatchMedia(false);

    const rafCallbacks: FrameRequestCallback[] = [];
    const rafSpy = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      rafCallbacks.push(cb);
      return 101;
    });
    const setTimeoutSpy = vi
      .spyOn(window, 'setTimeout')
      .mockImplementation((() => 202) as unknown as typeof window.setTimeout);
    const addResizeSpy = vi.spyOn(window, 'addEventListener');

    render(<PodiumConfetti />);

    const canvas = screen.getByTestId('podium-confetti');
    expect(canvas.tagName).toBe('CANVAS');
    expect(canvas).toHaveAttribute('aria-hidden', 'true');
    expect(rafSpy).toHaveBeenCalledTimes(1);
    expect(setTimeoutSpy).toHaveBeenCalledTimes(1);
    expect(addResizeSpy).toHaveBeenCalledWith('resize', expect.any(Function));
    expect(mediaQuery.addEventListener).toHaveBeenCalledWith('change', expect.any(Function));

    act(() => {
      rafCallbacks[0]?.(performance.now() + 16);
    });
    expect(ctxStub.clearRect).toHaveBeenCalled();
    expect(ctxStub.fillRect).toHaveBeenCalled();
  });

  it('does not render canvas or schedule rAF/setTimeout/resize when prefers-reduced-motion is reduce', () => {
    const ctxStub = createCanvas2dStub();
    const getContextSpy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctxStub);
    mockMatchMedia(true);

    const rafSpy = vi.spyOn(window, 'requestAnimationFrame');
    const setTimeoutSpy = vi.spyOn(window, 'setTimeout');
    const addEventSpy = vi.spyOn(window, 'addEventListener');

    render(<PodiumConfetti />);

    expect(screen.queryByTestId('podium-confetti')).not.toBeInTheDocument();
    expect(document.querySelector('canvas')).toBeNull();
    expect(getContextSpy).not.toHaveBeenCalled();
    expect(rafSpy).not.toHaveBeenCalled();
    expect(setTimeoutSpy).not.toHaveBeenCalled();
    expect(addEventSpy).not.toHaveBeenCalledWith('resize', expect.any(Function));
  });

  it('stops animation and cleans up immediately if prefers-reduced-motion changes to reduce', () => {
    const ctxStub = createCanvas2dStub();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctxStub);
    const { mediaQuery, triggerChange } = mockMatchMedia(false);

    vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(301);
    vi.spyOn(window, 'setTimeout').mockImplementation((() => 401) as unknown as typeof window.setTimeout);
    const cancelRafSpy = vi.spyOn(window, 'cancelAnimationFrame');
    const clearTimeoutSpy = vi.spyOn(window, 'clearTimeout');
    const removeResizeSpy = vi.spyOn(window, 'removeEventListener');

    render(<PodiumConfetti />);
    expect(screen.getByTestId('podium-confetti')).toBeInTheDocument();

    act(() => {
      triggerChange(true);
    });

    expect(screen.queryByTestId('podium-confetti')).not.toBeInTheDocument();
    expect(cancelRafSpy).toHaveBeenCalledWith(301);
    expect(clearTimeoutSpy).toHaveBeenCalledWith(401);
    expect(removeResizeSpy).toHaveBeenCalledWith('resize', expect.any(Function));
    expect(mediaQuery.removeEventListener).toHaveBeenCalledWith('change', expect.any(Function));
    expect(ctxStub.clearRect).toHaveBeenCalled();
  });

  it('cancels rAF, clears setTimeout, and removes resize & matchMedia listeners on unmount', () => {
    const ctxStub = createCanvas2dStub();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctxStub);
    const { mediaQuery } = mockMatchMedia(false);

    vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(501);
    vi.spyOn(window, 'setTimeout').mockImplementation((() => 601) as unknown as typeof window.setTimeout);
    const cancelRafSpy = vi.spyOn(window, 'cancelAnimationFrame');
    const clearTimeoutSpy = vi.spyOn(window, 'clearTimeout');
    const removeResizeSpy = vi.spyOn(window, 'removeEventListener');

    const { unmount } = render(<PodiumConfetti />);
    expect(screen.getByTestId('podium-confetti')).toBeInTheDocument();

    unmount();

    expect(cancelRafSpy).toHaveBeenCalledWith(501);
    expect(clearTimeoutSpy).toHaveBeenCalledWith(601);
    expect(removeResizeSpy).toHaveBeenCalledWith('resize', expect.any(Function));
    expect(mediaQuery.removeEventListener).toHaveBeenCalledWith('change', expect.any(Function));
    expect(ctxStub.clearRect).toHaveBeenCalled();
  });

  it('falls back cleanly without throwing when canvas 2d context is unavailable', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    mockMatchMedia(false);

    const rafSpy = vi.spyOn(window, 'requestAnimationFrame');
    const setTimeoutSpy = vi.spyOn(window, 'setTimeout');

    render(<PodiumConfetti />);

    expect(screen.queryByTestId('podium-confetti')).not.toBeInTheDocument();
    expect(rafSpy).not.toHaveBeenCalled();
    expect(setTimeoutSpy).not.toHaveBeenCalled();
  });
});
