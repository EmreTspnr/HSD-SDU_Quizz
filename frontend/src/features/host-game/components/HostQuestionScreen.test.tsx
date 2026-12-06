import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useHostStore } from '../store/useHostStore';
import { HostQuestionScreen } from './HostQuestionScreen';

vi.mock('../services/hostSocket', () => ({
  createHostRoom: vi.fn(),
  startHostedGame: vi.fn(),
  endCurrentQuestion: vi.fn(),
  goToNextQuestion: vi.fn(),
  resetHostedGame: vi.fn(),
}));

describe('HostQuestionScreen', () => {
  beforeEach(() => {
    useHostStore.getState().reset();
    vi.clearAllMocks();
  });

  afterEach(() => {
    useHostStore.getState().reset();
  });

  it('renders option tiles A, B, C, D with explicit text-white and option C with bg-amber-700', () => {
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
      text: 'Bulut bilişimde IaaS ne anlama gelir?',
      durationSec: 20,
      startedAt: Date.now(),
      options: [
        { id: 'A', text: 'Seçenek Alfa' },
        { id: 'B', text: 'Seçenek Beta' },
        { id: 'C', text: 'Seçenek Ceyhan' },
        { id: 'D', text: 'Seçenek Deniz' },
      ],
    });

    render(<HostQuestionScreen />);

    const expectedOptions = [
      { id: 'A', text: 'Seçenek Alfa' },
      { id: 'B', text: 'Seçenek Beta' },
      { id: 'C', text: 'Seçenek Ceyhan' },
      { id: 'D', text: 'Seçenek Deniz' },
    ];

    for (const opt of expectedOptions) {
      const tile = screen.getByText(opt.text).parentElement as HTMLElement;
      expect(tile).toHaveClass('text-white');
      expect(tile).not.toHaveClass('text-slate-950');

      if (opt.id === 'C') {
        expect(tile).toHaveClass('bg-amber-700');
        expect(tile).not.toHaveClass('bg-amber-500');
      }
    }
  });
});
