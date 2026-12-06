import type { OptionId } from '@/shared/contracts';

export const OPTION_COLORS: Record<OptionId, string> = {
  A: 'bg-rose-600 hover:bg-rose-500 border-rose-400/40 text-white',
  B: 'bg-sky-600 hover:bg-sky-500 border-sky-400/40 text-white',
  C: 'bg-amber-700 hover:bg-amber-600 border-amber-500/40 text-white',
  D: 'bg-emerald-600 hover:bg-emerald-500 border-emerald-400/40 text-white',
};

interface OptionTileProps {
  id: OptionId;
  text: string;
  selected?: boolean;
  isCorrect?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}

export function OptionTile({
  id,
  text,
  selected = false,
  isCorrect,
  disabled = false,
  onClick,
}: OptionTileProps) {
  const ringClass =
    isCorrect === true
      ? 'ring-4 ring-emerald-300'
      : isCorrect === false
        ? 'opacity-45'
        : selected
          ? 'ring-4 ring-white'
          : '';

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`flex min-h-24 w-full items-center gap-4 rounded-2xl border p-5 text-left text-lg font-bold shadow-md transition cursor-pointer disabled:cursor-default ${OPTION_COLORS[id]} ${ringClass}`}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-black/20 text-base font-black">
        {id}
      </span>
      <span className="leading-snug">{text}</span>
    </button>
  );
}
