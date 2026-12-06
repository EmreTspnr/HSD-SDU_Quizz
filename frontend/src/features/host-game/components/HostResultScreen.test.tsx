import { render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useHostStore } from '../store/useHostStore';
import { HostResultScreen } from './HostResultScreen';

vi.mock('../services/hostSocket', () => ({
  createHostRoom: vi.fn(),
  startHostedGame: vi.fn(),
  endCurrentQuestion: vi.fn(),
  goToNextQuestion: vi.fn(),
  resetHostedGame: vi.fn(),
}));

function setupHostResult(correctOptionId: 'A' | 'B' | 'C' | 'D' = 'C') {
  const store = useHostStore.getState();
  store.setRoomCreated({
    pin: '482910',
    quizId: 'quiz_1',
    quizTitle: 'HSD Bulut',
    totalQuestions: 3,
  });
  store.startQuestion({
    questionIndex: 0,
    totalQuestions: 3,
    text: 'Hangisi yüksek kontrastlı amber şıkkıdır?',
    durationSec: 20,
    startedAt: Date.now(),
    options: [
      { id: 'A', text: 'Birinci' },
      { id: 'B', text: 'İkinci' },
      { id: 'C', text: 'Üçüncü' },
      { id: 'D', text: 'Dördüncü' },
    ],
  });
  store.endQuestion({
    questionIndex: 0,
    correctOptionId,
    optionCounts: { A: 2, B: 3, C: 5, D: 1 },
    leaderboard: [{ id: 'p1', nickname: 'Ada', score: 950, streak: 1 }],
  });
}

describe('HostResultScreen', () => {
  beforeEach(() => {
    useHostStore.getState().reset();
    vi.clearAllMocks();
  });

  afterEach(() => {
    useHostStore.getState().reset();
  });

  it('renders A, B, C, D distribution badges with text-white and option C bar & badge with bg-amber-700', () => {
    setupHostResult('C');
    render(<HostResultScreen />);

    const distributionHeading = screen.getByRole('heading', { name: 'Cevap Dağılımı' });
    const chartCard = distributionHeading.closest('div')!.parentElement as HTMLElement;

    for (const id of ['A', 'B', 'C', 'D'] as const) {
      const badge = within(chartCard).getByText(id, { selector: 'span' });
      expect(badge).toHaveClass('text-white');
      expect(badge).not.toHaveClass('text-slate-950');

      const barFill = badge.previousElementSibling?.firstElementChild as HTMLElement;
      expect(barFill).not.toBeNull();

      if (id === 'C') {
        expect(badge).toHaveClass('bg-amber-700');
        expect(badge).not.toHaveClass('bg-amber-500');
        expect(barFill).toHaveClass('bg-amber-700');
        expect(barFill).not.toHaveClass('bg-amber-500');
      }
    }
  });

  it('keeps option C bar and badge styled with bg-amber-700 and text-white even when C is not the correct answer', () => {
    setupHostResult('A');
    render(<HostResultScreen />);

    const distributionHeading = screen.getByRole('heading', { name: 'Cevap Dağılımı' });
    const chartCard = distributionHeading.closest('div')!.parentElement as HTMLElement;
    const badgeC = within(chartCard).getByText('C', { selector: 'span' });
    const barFillC = badgeC.previousElementSibling?.firstElementChild as HTMLElement;

    expect(badgeC).toHaveClass('bg-amber-700', 'text-white');
    expect(badgeC).not.toHaveClass('bg-amber-500', 'text-slate-950');
    expect(barFillC).toHaveClass('bg-amber-700');
    expect(barFillC).not.toHaveClass('bg-amber-500');
  });
});
