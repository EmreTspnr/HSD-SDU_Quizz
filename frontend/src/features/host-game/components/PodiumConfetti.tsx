import { useEffect, useRef, useState } from 'react';

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  color: string;
  rotation: number;
  vr: number;
  tilt: number;
  vtilt: number;
  swayPhase: number;
  swayFreq: number;
  swayAmp: number;
  age: number;
  maxLife: number;
  alpha: number;
}

const MAX_DURATION_MS = 4200;
const FOLLOW_UP_DELAY_MS = 180;
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

const HSD_COLOR_TOKENS = [
  { cssVar: '--color-hsd', fallback: '#c7000b' },
  { cssVar: '--color-hsd-hover', fallback: '#dc1420' },
  { cssVar: '--color-hsd-deep', fallback: '#8f0008' },
  { cssVar: '--color-hsd-bright', fallback: '#ff4752' },
] as const;

const PODIUM_ACCENT_COLORS = [
  '#fcd34d',
  '#f59e0b',
  '#e2e8f0',
  '#cbd5e1',
  '#fb923c',
  '#d97706',
] as const;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function resolveConfettiPalette(): string[] {
  const styles = getComputedStyle(document.documentElement);
  const brandColors = HSD_COLOR_TOKENS.map(({ cssVar, fallback }) => {
    const value = styles.getPropertyValue(cssVar).trim();
    return value.length > 0 ? value : fallback;
  });

  return [
    brandColors[0],
    brandColors[0],
    brandColors[1],
    brandColors[2],
    brandColors[3],
    brandColors[3],
    PODIUM_ACCENT_COLORS[0],
    PODIUM_ACCENT_COLORS[0],
    PODIUM_ACCENT_COLORS[1],
    PODIUM_ACCENT_COLORS[2],
    PODIUM_ACCENT_COLORS[3],
    PODIUM_ACCENT_COLORS[4],
    PODIUM_ACCENT_COLORS[5],
  ];
}

function randomRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function pickColor(palette: string[]): string {
  return palette[Math.floor(Math.random() * palette.length)] ?? '#c7000b';
}

function createBurstParticles(
  originX: number,
  originY: number,
  count: number,
  angleMinRad: number,
  angleMaxRad: number,
  speedMin: number,
  speedMax: number,
  palette: string[],
): ConfettiParticle[] {
  const items: ConfettiParticle[] = [];
  for (let i = 0; i < count; i += 1) {
    const angle = randomRange(angleMinRad, angleMaxRad);
    const speed = randomRange(speedMin, speedMax);
    items.push({
      x: originX + randomRange(-14, 14),
      y: originY + randomRange(-10, 10),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      width: randomRange(7, 12),
      height: randomRange(4, 8),
      color: pickColor(palette),
      rotation: randomRange(0, Math.PI * 2),
      vr: randomRange(-8, 8),
      tilt: randomRange(0, Math.PI * 2),
      vtilt: randomRange(5, 11),
      swayPhase: randomRange(0, Math.PI * 2),
      swayFreq: randomRange(3, 6),
      swayAmp: randomRange(18, 46),
      age: 0,
      maxLife: randomRange(2.6, 3.8),
      alpha: 1,
    });
  }
  return items;
}

export function PodiumConfetti() {
  const [isActive, setIsActive] = useState<boolean>(() => !prefersReducedMotion());
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!isActive) return;

    let disposed = false;
    let rafId: number | null = null;
    let followUpTimerId: number | null = null;
    let volleyPending = true;

    const mediaQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia(REDUCED_MOTION_QUERY)
        : null;

    if (mediaQuery?.matches) {
      setIsActive(false);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setIsActive(false);
      return;
    }

    let viewportWidth = Math.max(window.innerWidth, 1);
    let viewportHeight = Math.max(window.innerHeight, 1);

    const syncCanvasSize = () => {
      if (disposed) return;
      viewportWidth = Math.max(window.innerWidth, 1);
      viewportHeight = Math.max(window.innerHeight, 1);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(viewportWidth * dpr);
      canvas.height = Math.floor(viewportHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const handleMotionChange = (event: MediaQueryListEvent) => {
      if (disposed || !event.matches) return;
      cleanupResources();
      setIsActive(false);
    };

    const cleanupResources = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (followUpTimerId !== null) {
        window.clearTimeout(followUpTimerId);
        followUpTimerId = null;
      }
      window.removeEventListener('resize', syncCanvasSize);
      if (mediaQuery) {
        if (typeof mediaQuery.removeEventListener === 'function') {
          mediaQuery.removeEventListener('change', handleMotionChange);
        } else if (typeof mediaQuery.removeListener === 'function') {
          mediaQuery.removeListener(handleMotionChange);
        }
      }
      ctx.clearRect(0, 0, viewportWidth, viewportHeight);
    };

    syncCanvasSize();
    window.addEventListener('resize', syncCanvasSize);
    if (mediaQuery) {
      if (typeof mediaQuery.addEventListener === 'function') {
        mediaQuery.addEventListener('change', handleMotionChange);
      } else if (typeof mediaQuery.addListener === 'function') {
        mediaQuery.addListener(handleMotionChange);
      }
    }

    const palette = resolveConfettiPalette();
    const speedScale = Math.max(0.75, Math.min(1.25, viewportHeight / 800));
    const particles: ConfettiParticle[] = [
      ...createBurstParticles(
        viewportWidth * 0.08,
        viewportHeight * 0.72,
        38,
        -1.26,
        -0.52,
        540 * speedScale,
        920 * speedScale,
        palette,
      ),
      ...createBurstParticles(
        viewportWidth * 0.92,
        viewportHeight * 0.72,
        38,
        -Math.PI + 0.52,
        -Math.PI + 1.26,
        540 * speedScale,
        920 * speedScale,
        palette,
      ),
      ...createBurstParticles(
        viewportWidth * 0.5,
        viewportHeight * 0.18,
        24,
        -Math.PI * 0.85,
        -Math.PI * 0.15,
        260 * speedScale,
        560 * speedScale,
        palette,
      ),
    ];

    followUpTimerId = window.setTimeout(() => {
      followUpTimerId = null;
      if (disposed) return;
      volleyPending = false;
      particles.push(
        ...createBurstParticles(
          viewportWidth * 0.18,
          viewportHeight * 0.56,
          14,
          -1.35,
          -0.65,
          440 * speedScale,
          760 * speedScale,
          palette,
        ),
        ...createBurstParticles(
          viewportWidth * 0.82,
          viewportHeight * 0.56,
          14,
          -Math.PI + 0.65,
          -Math.PI + 1.35,
          440 * speedScale,
          760 * speedScale,
          palette,
        ),
      );
    }, FOLLOW_UP_DELAY_MS);

    const startTime = performance.now();
    let lastTime = startTime;
    const gravity = 760;

    const tick = (now: number) => {
      if (disposed) return;

      const elapsedMs = now - startTime;
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      ctx.clearRect(0, 0, viewportWidth, viewportHeight);

      const globalFade =
        elapsedMs > MAX_DURATION_MS - 450
          ? Math.max(0, (MAX_DURATION_MS - elapsedMs) / 450)
          : 1;

      const dragX = Math.exp(-1.35 * dt);
      const dragY = Math.exp(-0.55 * dt);

      let writeIndex = 0;
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        if (!p) continue;

        p.age += dt;
        p.vx *= dragX;
        p.vy = p.vy * dragY + gravity * dt;
        p.swayPhase += p.swayFreq * dt;
        p.x += (p.vx + Math.sin(p.swayPhase) * p.swayAmp) * dt;
        p.y += p.vy * dt;
        p.rotation += p.vr * dt;
        p.tilt += p.vtilt * dt;

        const lifeRemaining = p.maxLife - p.age;
        const lifeAlpha = lifeRemaining < 0.8 ? Math.max(0, lifeRemaining / 0.8) : 1;
        p.alpha = lifeAlpha * globalFade;

        if (p.alpha <= 0.01 || p.y > viewportHeight + 48) {
          continue;
        }

        const scaleX = Math.cos(p.tilt);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.scale(Math.abs(scaleX) < 0.15 ? 0.15 : scaleX, 1);
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.width / 2, -p.height / 2, p.width, p.height);
        ctx.restore();

        particles[writeIndex] = p;
        writeIndex += 1;
      }
      particles.length = writeIndex;

      if (elapsedMs >= MAX_DURATION_MS || (!volleyPending && particles.length === 0)) {
        cleanupResources();
        if (!disposed) {
          setIsActive(false);
        }
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cleanupResources();
    };
  }, [isActive]);

  if (!isActive) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="podium-confetti"
      className="pointer-events-none fixed inset-0 z-50 h-full w-full"
    />
  );
}
