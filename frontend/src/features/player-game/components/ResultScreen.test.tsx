import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { usePlayerStore } from '../store/usePlayerStore';
import { QUESTION, TOKEN, rejoinedLobby, rejoinedResult } from '../test/fixtures';
import { ResultScreen } from './ResultScreen';

const store = usePlayerStore.getState;

/** "Senin cevabın" / "Doğru cevap" satırındaki şık metni */
function answerRow(label: string) {
  const term = screen.queryByText(label, { selector: 'dt' });
  return term ? within(term.parentElement as HTMLElement) : null;
}

describe('ResultScreen', () => {
  beforeEach(() => {
    store().reset();
  });

  describe('sonuç ekranına yeniden bağlanınca (player:rejoined)', () => {
    it('yanlış cevap: "Yanlış", seçilen şık ve doğru şıkkın metni', () => {
      store().applyRejoined(rejoinedResult(), TOKEN);
      render(<ResultScreen />);

      expect(screen.getByRole('heading', { name: /Yanlış/ })).toBeInTheDocument();
      expect(answerRow('Senin cevabın')?.getByText('404')).toBeInTheDocument();
      expect(answerRow('Doğru cevap')?.getByText('200')).toBeInTheDocument();
    });

    it('doğru cevap: "Doğru!", seçilen şık; ayrıca "Doğru cevap" satırı yok', () => {
      store().applyRejoined(
        rejoinedResult({
          answeredOptionId: 'B',
          myResult: { isCorrect: true, earnedPoints: 880, totalScore: 1760, rank: 1, streak: 2 },
        }),
        TOKEN,
      );
      render(<ResultScreen />);

      expect(screen.getByRole('heading', { name: /Doğru!/ })).toBeInTheDocument();
      expect(answerRow('Senin cevabın')?.getByText('200')).toBeInTheDocument();
      expect(answerRow('Doğru cevap')).toBeNull();
    });

    it('cevap vermemiş: "Cevap vermedin" ve sadece doğru şık', () => {
      store().applyRejoined(rejoinedResult({ hasAnswered: false, answeredOptionId: null }), TOKEN);
      render(<ResultScreen />);

      expect(screen.getByRole('heading', { name: /Cevap vermedin/ })).toBeInTheDocument();
      expect(answerRow('Senin cevabın')).toBeNull();
      expect(answerRow('Doğru cevap')?.getByText('200')).toBeInTheDocument();
    });

    it('soru numarasını gösterir', () => {
      store().applyRejoined(rejoinedResult(), TOKEN);
      render(<ResultScreen />);

      expect(screen.getByText('Soru 2/3 sonucu')).toBeInTheDocument();
    });
  });

  it('normal akışta da seçilen şık ve doğru şık gösterilir', () => {
    store().applyRejoined(rejoinedLobby(), TOKEN);
    store().startQuestion(QUESTION);
    store().startSubmitting('A');
    store().setAnswerAck({ questionIndex: QUESTION.questionIndex, optionId: 'A' });
    store().endQuestion({
      questionIndex: QUESTION.questionIndex,
      correctOptionId: 'B',
      optionCounts: {},
      leaderboard: [],
    });
    store().setQuestionResult({
      isCorrect: false,
      earnedPoints: 0,
      totalScore: 880,
      rank: 2,
      streak: 0,
    });
    render(<ResultScreen />);

    expect(screen.getByRole('heading', { name: /Yanlış/ })).toBeInTheDocument();
    expect(answerRow('Senin cevabın')?.getByText('404')).toBeInTheDocument();
    expect(answerRow('Doğru cevap')?.getByText('200')).toBeInTheDocument();
  });

  describe('şık rozeti renk tutarlılığı (R1)', () => {
    it('C şıkkı hem seçilen hem doğru cevap satırında text-white ve bg-amber-700 ile görünür', () => {
      store().applyRejoined(
        rejoinedResult({
          answeredOptionId: 'C',
          questionEnded: {
            questionIndex: QUESTION.questionIndex,
            correctOptionId: 'C',
            optionCounts: { A: 0, B: 0, C: 1, D: 0 },
            leaderboard: [],
          },
          myResult: { isCorrect: true, earnedPoints: 900, totalScore: 1780, rank: 1, streak: 1 },
        }),
        TOKEN,
      );
      render(<ResultScreen />);

      const selectedRow = answerRow('Senin cevabın');
      expect(selectedRow).not.toBeNull();
      const badgeC = selectedRow!.getByText('C', { selector: 'span[aria-hidden="true"]' });
      expect(badgeC).toHaveClass('text-white', 'bg-amber-700');
      expect(badgeC).not.toHaveClass('text-slate-950', 'bg-amber-500');
    });

    it('yanlış cevapta doğru cevap C şıkkıysa rozeti text-white ve bg-amber-700 taşır', () => {
      store().applyRejoined(
        rejoinedResult({
          answeredOptionId: 'A',
          questionEnded: {
            questionIndex: QUESTION.questionIndex,
            correctOptionId: 'C',
            optionCounts: { A: 1, B: 0, C: 1, D: 0 },
            leaderboard: [],
          },
          myResult: { isCorrect: false, earnedPoints: 0, totalScore: 880, rank: 2, streak: 0 },
        }),
        TOKEN,
      );
      render(<ResultScreen />);

      const badgeA = answerRow('Senin cevabın')!.getByText('A', {
        selector: 'span[aria-hidden="true"]',
      });
      const badgeC = answerRow('Doğru cevap')!.getByText('C', {
        selector: 'span[aria-hidden="true"]',
      });

      expect(badgeA).toHaveClass('text-white');
      expect(badgeA).not.toHaveClass('text-slate-950');
      expect(badgeC).toHaveClass('text-white', 'bg-amber-700');
      expect(badgeC).not.toHaveClass('text-slate-950', 'bg-amber-500');
    });
  });
});
