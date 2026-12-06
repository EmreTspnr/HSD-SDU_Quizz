import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createEmptyQuizDraft, OPTION_IDS } from '../types/builderTypes';
import { QuestionEditor } from './QuestionEditor';

describe('QuestionEditor', () => {
  it('renders A, B, C, D option badges with explicit text-white and uses bg-amber-700 for C', () => {
    const draft = createEmptyQuizDraft();
    draft.title = 'Örnek Quiz';
    draft.questions[0].text = 'Test sorusu';
    draft.questions[0].options = {
      A: 'Yanıt A',
      B: 'Yanıt B',
      C: 'Yanıt C',
      D: 'Yanıt D',
    };

    render(
      <QuestionEditor
        draft={draft}
        selectedIndex={0}
        saving={false}
        error={null}
        onChangeDraft={vi.fn()}
        onSelectIndex={vi.fn()}
        onBack={vi.fn()}
        onSave={vi.fn()}
      />,
    );

    for (const id of OPTION_IDS) {
      const input = screen.getByLabelText(`${id} şıkkı metni`);
      const optionRow = input.parentElement as HTMLElement;
      const badge = within(optionRow).getByText(id, { selector: 'span' });

      expect(badge).toHaveClass('text-white');
      expect(badge).not.toHaveClass('text-slate-950');

      if (id === 'C') {
        expect(badge).toHaveClass('bg-amber-700');
        expect(badge).not.toHaveClass('bg-amber-500');
      }
    }
  });
});
