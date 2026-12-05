import { useState, type SyntheticEvent } from 'react';

export const PIN_LENGTH = 6;

interface PinInputProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  describedBy?: string;
  disabled?: boolean;
}

/** Rakam dışı her şeyi atar ve PIN uzunluğuyla sınırlar (yapıştırma dahil) */
export function sanitizePin(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, PIN_LENGTH);
}

/**
 * Tek bir gerçek <input> (telefonda sayı klavyesi, yapıştırma, SMS autofill çalışır)
 * ve onun altında 6 görsel hane. Haneler yalnızca görüntüdür (aria-hidden).
 */
export function PinInput({ id, value, onChange, invalid, describedBy, disabled }: PinInputProps) {
  const [focused, setFocused] = useState(false);
  const activeIndex = Math.min(value.length, PIN_LENGTH - 1);

  // İmleci hep sona sabitle: haneler ortadan düzenlenemez, sadece sondan silinir
  const pinCaretToEnd = (event: SyntheticEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const end = input.value.length;
    if (input.selectionStart !== end || input.selectionEnd !== end) {
      input.setSelectionRange(end, end);
    }
  };

  return (
    <div className="relative">
      <input
        id={id}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="one-time-code"
        enterKeyHint="next"
        maxLength={PIN_LENGTH}
        value={value}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onChange={(event) => onChange(sanitizePin(event.target.value))}
        onFocus={(event) => {
          setFocused(true);
          pinCaretToEnd(event);
        }}
        onBlur={() => setFocused(false)}
        onSelect={pinCaretToEnd}
        className="absolute inset-0 z-10 h-full w-full cursor-text appearance-none rounded-xl bg-transparent text-base text-transparent caret-transparent outline-none selection:bg-transparent disabled:cursor-not-allowed"
      />

      <div aria-hidden="true" className="grid grid-cols-6 gap-2">
        {Array.from({ length: PIN_LENGTH }, (_, index) => {
          const digit = value[index] ?? '';
          const isActive = focused && index === activeIndex;
          const borderClass = isActive
            ? 'border-slate-100'
            : invalid
              ? 'border-hsd-bright'
              : digit
                ? 'border-slate-500'
                : 'border-slate-700';

          return (
            <div
              key={index}
              className={`relative flex aspect-[4/5] items-center justify-center rounded-xl border-2 bg-slate-900 text-3xl font-bold tabular-nums text-slate-50 transition-colors duration-150 ${borderClass} ${disabled ? 'opacity-60' : ''}`}
            >
              {digit}
              {isActive && !digit && (
                <span className="h-8 w-0.5 rounded-full bg-hsd-bright motion-safe:animate-pulse" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
