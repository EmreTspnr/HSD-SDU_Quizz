import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { OptionId } from '@/shared/contracts';
import { OPTION_COLORS, OptionTile } from '@/shared/ui';

const OPTION_IDS: readonly OptionId[] = ['A', 'B', 'C', 'D'];

describe('OptionTile & OPTION_COLORS', () => {
  it('defines explicit text-white for A, B, C, D and uses high-contrast bg-amber-700 for C', () => {
    for (const id of OPTION_IDS) {
      const classes = OPTION_COLORS[id].split(/\s+/);
      expect(classes).toContain('text-white');
      expect(classes).not.toContain('text-slate-950');
    }

    const optionCClasses = OPTION_COLORS.C.split(/\s+/);
    expect(optionCClasses).toContain('bg-amber-700');
    expect(optionCClasses).toContain('hover:bg-amber-600');
    expect(optionCClasses).not.toContain('bg-amber-500');
    expect(optionCClasses).not.toContain('text-slate-950');
  });

  it.each(OPTION_IDS)('renders option %s button with explicit text-white and without text-slate-950', (id) => {
    render(<OptionTile id={id} text={`Seçenek ${id}`} />);

    const button = screen.getByRole('button', { name: new RegExp(`Seçenek ${id}`) });
    expect(button).toHaveClass('text-white');
    expect(button).not.toHaveClass('text-slate-950');

    if (id === 'C') {
      expect(button).toHaveClass('bg-amber-700');
      expect(button).not.toHaveClass('bg-amber-500');
    }
  });

  it('preserves click handling and selection/correctness states', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    const { rerender } = render(<OptionTile id="C" text="Amber Seçenek" onClick={onClick} />);
    const button = screen.getByRole('button', { name: /Amber Seçenek/ });

    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(<OptionTile id="C" text="Amber Seçenek" selected />);
    expect(button).toHaveClass('ring-4', 'ring-white', 'text-white', 'bg-amber-700');

    rerender(<OptionTile id="C" text="Amber Seçenek" isCorrect />);
    expect(button).toHaveClass('ring-4', 'ring-emerald-300', 'text-white', 'bg-amber-700');
  });
});
