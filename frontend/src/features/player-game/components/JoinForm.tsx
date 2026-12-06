import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import { joinRoom } from '../services/playerSocket';
import { PIN_LENGTH, PinInput } from './PinInput';

export const NICKNAME_MIN = 2;
export const NICKNAME_MAX = 20;

function validatePin(pin: string): string | null {
  return pin.length === PIN_LENGTH ? null : `PIN ${PIN_LENGTH} haneli olmalı.`;
}

function validateNickname(nickname: string): string | null {
  const length = nickname.trim().length;
  return length >= NICKNAME_MIN && length <= NICKNAME_MAX
    ? null
    : `Takma ad ${NICKNAME_MIN}-${NICKNAME_MAX} karakter olmalı.`;
}

interface JoinFormProps {
  pin: string;
  onPinChange: (pin: string) => void;
  nicknameFocusKey?: string | null;
}

export function JoinForm({ pin, onPinChange, nicknameFocusKey }: JoinFormProps) {
  const [nickname, setNickname] = useState('');
  const [showFieldErrors, setShowFieldErrors] = useState(false);
  const nicknameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!nicknameFocusKey) return;
    const input = nicknameInputRef.current;
    if (input && !input.disabled) {
      input.focus();
    }
  }, [nicknameFocusKey]);

  const joinStatus = usePlayerStore((state) => state.joinStatus);
  const joinError = usePlayerStore((state) => state.joinError);
  const clearJoinError = usePlayerStore((state) => state.clearJoinError);

  const isJoining = joinStatus === 'joining';
  const pinError = showFieldErrors ? validatePin(pin) : null;
  const nicknameError = showFieldErrors ? validateNickname(nickname) : null;
  const nicknameLength = nickname.trim().length;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isJoining) return;

    const pinProblem = validatePin(pin);
    const nicknameProblem = validateNickname(nickname);
    if (pinProblem || nicknameProblem) {
      setShowFieldErrors(true);
      const firstInvalidId = pinProblem ? 'join-pin' : 'join-nickname';
      document.getElementById(firstInvalidId)?.focus();
      return;
    }

    joinRoom(pin, nickname.trim());
  };

  const handlePinChange = (value: string) => {
    if (joinError) clearJoinError();
    onPinChange(value);
  };

  const handleNicknameChange = (value: string) => {
    if (joinError) clearJoinError();
    setNickname(value);
  };

  return (
    <form noValidate onSubmit={handleSubmit} aria-busy={isJoining}>
      <h1 className="text-[2.5rem] font-black leading-none tracking-[-0.03em] text-slate-50">
        Oyuna katıl
      </h1>
      <p className="mt-3 text-base text-slate-400">
        Büyük ekrandaki PIN'i gir, sonra bir takma ad seç.
      </p>

      <div className="mt-9">
        <label htmlFor="join-pin" className="block text-sm font-semibold text-slate-200">
          Oyun PIN'i
        </label>
        <div className="mt-2">
          <PinInput
            id="join-pin"
            value={pin}
            onChange={handlePinChange}
            invalid={Boolean(pinError)}
            describedBy={pinError ? 'join-pin-error' : undefined}
            disabled={isJoining}
          />
        </div>
        {pinError && (
          <p id="join-pin-error" className="mt-2 text-sm text-hsd-bright">
            {pinError}
          </p>
        )}
      </div>

      <div className="mt-7">
        <div className="flex items-baseline justify-between">
          <label htmlFor="join-nickname" className="block text-sm font-semibold text-slate-200">
            Takma ad
          </label>
          <span
            className={`text-sm tabular-nums ${
              nicknameLength > NICKNAME_MAX ? 'text-hsd-bright' : 'text-slate-400'
            }`}
            aria-hidden="true"
          >
            {nicknameLength}/{NICKNAME_MAX}
          </span>
        </div>
        <input
          id="join-nickname"
          ref={nicknameInputRef}
          type="text"
          value={nickname}
          onChange={(event) => handleNicknameChange(event.target.value)}
          maxLength={NICKNAME_MAX}
          autoComplete="nickname"
          autoCapitalize="words"
          spellCheck={false}
          enterKeyHint="go"
          disabled={isJoining}
          aria-invalid={Boolean(nicknameError) || undefined}
          aria-describedby={nicknameError ? 'join-nickname-error' : 'join-nickname-hint'}
          placeholder="Örn. Selim"
          className={`mt-2 h-14 w-full rounded-xl border-2 bg-slate-900 px-4 text-lg font-semibold text-slate-50 outline-none transition-colors duration-150 placeholder:font-normal placeholder:text-slate-400 focus:border-slate-100 disabled:opacity-60 ${
            nicknameError ? 'border-hsd-bright' : 'border-slate-700'
          }`}
        />
        {nicknameError ? (
          <p id="join-nickname-error" className="mt-2 text-sm text-hsd-bright">
            {nicknameError}
          </p>
        ) : (
          <p id="join-nickname-hint" className="mt-2 text-sm text-slate-400">
            Büyük ekranda bu ad görünecek. {NICKNAME_MIN}-{NICKNAME_MAX} karakter.
          </p>
        )}
      </div>

      {/* Backend'in room:error mesajı olduğu gibi gösterilir */}
      <div role="alert" aria-live="assertive">
        {joinError && (
          <div className="mt-7 flex items-start gap-3 rounded-xl border border-hsd-bright/60 bg-hsd-deep/30 p-4">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-hsd-bright" aria-hidden="true" />
            <p className="text-base font-medium text-slate-50">{joinError}</p>
          </div>
        )}
      </div>

      <button
        type="submit"
        disabled={isJoining}
        className="mt-8 flex h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-hsd text-lg font-bold text-white transition-[background-color,transform] duration-150 hover:bg-hsd-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-slate-100 active:scale-[0.98] disabled:cursor-wait disabled:bg-hsd-deep disabled:active:scale-100"
      >
        {isJoining ? (
          <>
            <Loader2 className="h-5 w-5 motion-safe:animate-spin" aria-hidden="true" />
            Katılıyor…
          </>
        ) : (
          'Katıl'
        )}
      </button>
    </form>
  );
}
