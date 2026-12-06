import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Loader2, ShieldAlert, Smartphone } from 'lucide-react';
import {
  clearAdminKey,
  getAdminKey,
  getHttpErrorStatus,
  setAdminKey,
} from '@/services/api/adminAuth';
import { extractApiErrorMessage } from '@/services/api/httpClient';
import { quizApi } from '@/services/api/quizApi';
import { BackButton } from './BackButton';

const ORGANIZER_CONFIRMED_KEY = 'hsd-quizz:organizer-confirmed';
let inMemoryOrganizerConfirmed = false;

export function isOrganizerConfirmed(): boolean {
  if (!getAdminKey().trim()) {
    return false;
  }
  if (inMemoryOrganizerConfirmed) {
    return true;
  }
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      const confirmed =
        window.sessionStorage.getItem(ORGANIZER_CONFIRMED_KEY) === 'true';
      if (confirmed) {
        inMemoryOrganizerConfirmed = true;
      }
      return confirmed;
    }
  } catch {
    return inMemoryOrganizerConfirmed;
  }
  return inMemoryOrganizerConfirmed;
}

export function confirmOrganizerAccess(adminKey?: string): void {
  if (adminKey !== undefined) {
    setAdminKey(adminKey);
  }
  const effectiveKey = (adminKey ?? getAdminKey()).trim();
  if (!effectiveKey) {
    return;
  }
  inMemoryOrganizerConfirmed = true;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(ORGANIZER_CONFIRMED_KEY, 'true');
    }
  } catch {
    // Fallback already recorded in memory
  }
}

export function resetOrganizerConfirmation(): void {
  inMemoryOrganizerConfirmed = false;
  clearAdminKey();
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.removeItem(ORGANIZER_CONFIRMED_KEY);
    }
  } catch {
    // Fallback already cleared in memory
  }
}

export interface OrganizerGateProps {
  areaName: 'Host' | 'Quiz Builder' | 'Yönetici Paneli';
  onConfirm: () => void;
}

export function OrganizerGate({ areaName, onConfirm }: OrganizerGateProps) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (authError && !verifying) {
      passwordInputRef.current?.focus();
    }
  }, [authError, verifying]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (verifying) return;

    const trimmedPassword = password.trim();
    if (!trimmedPassword) {
      resetOrganizerConfirmation();
      setAuthError('Bu alan yönetici şifresiyle korunuyor. Lütfen yönetici şifresini gir.');
      passwordInputRef.current?.focus();
      return;
    }

    setVerifying(true);
    setAuthError(null);

    try {
      await quizApi.verifyAdmin(trimmedPassword);
      setAdminKey(trimmedPassword);
      confirmOrganizerAccess(trimmedPassword);
      onConfirm();
    } catch (err) {
      resetOrganizerConfirmation();
      const status = getHttpErrorStatus(err);
      if (status === 401) {
        setAuthError('Yönetici şifresi hatalı. Lütfen kontrol edip tekrar dene.');
      } else if (status === 503) {
        setAuthError(
          'Sunucuda yönetici şifresi (ADMIN_KEY) tanımlı değil. Yönetici erişimi şu anda kapalı.',
        );
      } else if (status !== null && status >= 500) {
        setAuthError(
          `Sunucu doğrulama sırasında hata verdi (HTTP ${status}). Backend bağlantısını kontrol edip tekrar dene.`,
        );
      } else if (status === null) {
        setAuthError(
          extractApiErrorMessage(
            err,
            'Sunucuya ulaşılamadığı için yönetici doğrulaması yapılamadı. Bağlantını kontrol edip tekrar dene.',
          ),
        );
      } else {
        setAuthError(
          extractApiErrorMessage(
            err,
            'Yönetici doğrulaması reddedildi. Lütfen tekrar dene.',
          ),
        );
      }
    } finally {
      setVerifying(false);
    }
  };

  return (
    <section
      aria-labelledby="organizer-gate-heading"
      className="mx-auto w-full max-w-xl"
    >
      <div className="mb-5">
        <BackButton to="/" />
      </div>

      <form
        onSubmit={(event) => void handleSubmit(event)}
        noValidate
        className="rounded-2xl border border-slate-800 bg-slate-900 p-6 sm:p-8"
      >
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-hsd/15 text-hsd-bright">
          <ShieldAlert className="h-5 w-5" aria-hidden="true" />
        </span>

        <h1
          id="organizer-gate-heading"
          className="mt-5 text-2xl font-black tracking-[-0.03em] text-slate-50 sm:text-3xl"
        >
          Yönetici Ekranına Geçiyorsun
        </h1>

        <p className="mt-3 max-w-[65ch] text-base leading-relaxed text-slate-300">
          {areaName} alanı, etkinlikte odaları ve soruları yöneten kulüp yöneticileri
          içindir. Yarışmaya katılmak isteyen bir katılımcıysan oyuncu ekranına
          geçebilirsin.
        </p>

        <div className="mt-6">
          <label
            htmlFor="organizer-admin-key"
            className="block text-sm font-semibold text-slate-200"
          >
            Yönetici şifresi
          </label>
          <div className="relative mt-2">
            <input
              ref={passwordInputRef}
              id="organizer-admin-key"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (authError) setAuthError(null);
              }}
              autoComplete="current-password"
              disabled={verifying}
              aria-invalid={Boolean(authError) || undefined}
              aria-describedby={authError ? 'organizer-admin-key-error' : undefined}
              placeholder="Yönetici şifresini gir"
              className={`h-12 w-full rounded-xl border bg-slate-950 pr-12 pl-4 text-base text-slate-50 placeholder:text-slate-500 focus:outline-none disabled:opacity-60 ${
                authError
                  ? 'border-hsd-bright focus:border-hsd-bright'
                  : 'border-slate-700 focus:border-hsd-bright'
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
              className="absolute inset-y-0 right-1.5 my-auto inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hsd-bright"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          {authError && (
            <p
              id="organizer-admin-key-error"
              role="alert"
              className="mt-2.5 flex items-center gap-2 text-sm font-medium text-hsd-bright"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{authError}</span>
            </p>
          )}
        </div>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Link
            to="/play"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-hsd px-5 text-sm font-bold text-white transition-colors hover:bg-hsd-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hsd-bright sm:h-12"
          >
            <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Oyuncu Ekranına Git</span>
          </Link>

          <button
            type="submit"
            disabled={verifying}
            className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-5 text-sm font-semibold text-slate-100 transition-colors hover:border-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hsd-bright disabled:cursor-not-allowed disabled:opacity-60 sm:h-12"
          >
            {verifying && (
              <Loader2 className="h-4 w-4 shrink-0 motion-safe:animate-spin" aria-hidden="true" />
            )}
            <span>Yöneticiyim, Devam Et</span>
          </button>
        </div>
      </form>
    </section>
  );
}
