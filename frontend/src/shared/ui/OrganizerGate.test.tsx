import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HostGamePage } from '@/features/host-game/pages/HostGamePage';
import { useHostStore } from '@/features/host-game/store/useHostStore';
import { QuizBuilderPage } from '@/features/quiz-builder/pages/QuizBuilderPage';
import { clearAdminKey, getAdminKey, setAdminKey } from '@/services/api/adminAuth';
import { quizApi } from '@/services/api/quizApi';
import { OrganizerGate, isOrganizerConfirmed, resetOrganizerConfirmation } from './OrganizerGate';

vi.mock('@/services/api/quizApi', () => ({
  quizApi: {
    health: vi.fn(),
    verifyAdmin: vi.fn(),
    list: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
}));

vi.mock('@/features/host-game/services/hostSocket', () => ({
  createHostRoom: vi.fn(),
  startHostedGame: vi.fn(),
  endCurrentQuestion: vi.fn(),
  goToNextQuestion: vi.fn(),
  resetHostedGame: vi.fn(),
}));

describe('OrganizerGate fail-closed auth and storage boundaries', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.sessionStorage.clear();
    resetOrganizerConfirmation();
    useHostStore.getState().reset();
    vi.mocked(quizApi.verifyAdmin).mockResolvedValue({ authenticated: true });
    vi.mocked(quizApi.list).mockResolvedValue([]);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    window.sessionStorage.clear();
    resetOrganizerConfirmation();
    useHostStore.getState().reset();
  });

  it('rejects empty password client-side without calling verifyAdmin or granting access', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <OrganizerGate areaName="Yönetici Paneli" onConfirm={onConfirm} />
      </MemoryRouter>,
    );

    const passwordInput = screen.getByLabelText('Yönetici şifresi');
    await user.click(screen.getByRole('button', { name: 'Yöneticiyim, Devam Et' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Bu alan yönetici şifresiyle korunuyor. Lütfen yönetici şifresini gir.',
    );
    expect(quizApi.verifyAdmin).not.toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
    expect(isOrganizerConfirmed()).toBe(false);
    expect(getAdminKey()).toBe('');
    expect(passwordInput).toHaveFocus();
  });

  it('rejects whitespace-only password client-side without calling verifyAdmin or granting access', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <OrganizerGate areaName="Yönetici Paneli" onConfirm={onConfirm} />
      </MemoryRouter>,
    );

    const passwordInput = screen.getByLabelText('Yönetici şifresi');
    await user.type(passwordInput, '     ');
    await user.click(screen.getByRole('button', { name: 'Yöneticiyim, Devam Et' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Bu alan yönetici şifresiyle korunuyor. Lütfen yönetici şifresini gir.',
    );
    expect(quizApi.verifyAdmin).not.toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
    expect(isOrganizerConfirmed()).toBe(false);
    expect(getAdminKey()).toBe('');
    expect(passwordInput).toHaveFocus();
  });

  it.each([
    {
      name: 'HTTP 401 unauthorized',
      err: { response: { status: 401 } },
      expectedMessage: 'Yönetici şifresi hatalı. Lütfen kontrol edip tekrar dene.',
    },
    {
      name: 'HTTP 503 unconfigured ADMIN_KEY',
      err: { response: { status: 503 } },
      expectedMessage:
        'Sunucuda yönetici şifresi (ADMIN_KEY) tanımlı değil. Yönetici erişimi şu anda kapalı.',
    },
    {
      name: 'HTTP 500 server error',
      err: { response: { status: 500 } },
      expectedMessage: 'Sunucu doğrulama sırasında hata verdi (HTTP 500)',
    },
    {
      name: 'HTTP 403 unexpected 4xx',
      err: { response: { status: 403 } },
      expectedMessage: 'Yönetici doğrulaması reddedildi. Lütfen tekrar dene.',
    },
    {
      name: 'network error without HTTP response',
      err: new Error('Network Error'),
      expectedMessage:
        'Sunucuya ulaşılamadığı için yönetici doğrulaması yapılamadı. Bağlantını kontrol edip tekrar dene.',
    },
  ])(
    'fails closed on $name, clears stored key, and focuses password input',
    async ({ err, expectedMessage }) => {
      const user = userEvent.setup();
      const onConfirm = vi.fn();
      vi.mocked(quizApi.verifyAdmin).mockRejectedValueOnce(err);

      render(
        <MemoryRouter initialEntries={['/builder']}>
          <OrganizerGate areaName="Quiz Builder" onConfirm={onConfirm} />
        </MemoryRouter>,
      );

      const passwordInput = screen.getByLabelText('Yönetici şifresi');
      await user.type(passwordInput, 'deneme-sifre');
      await user.click(screen.getByRole('button', { name: 'Yöneticiyim, Devam Et' }));

      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent(expectedMessage);
      expect(onConfirm).not.toHaveBeenCalled();
      expect(isOrganizerConfirmed()).toBe(false);
      expect(getAdminKey()).toBe('');
      expect(window.sessionStorage.getItem('hsd-quizz:organizer-confirmed')).toBeNull();
      await waitFor(() => {
        expect(passwordInput).toHaveFocus();
      });
    },
  );

  it('ignores stale sessionStorage confirmation without an admin key and never pre-fills stale key', () => {
    window.sessionStorage.setItem('hsd-quizz:organizer-confirmed', 'true');
    expect(isOrganizerConfirmed()).toBe(false);

    setAdminKey('stale-key-not-confirmed');
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <OrganizerGate areaName="Yönetici Paneli" onConfirm={vi.fn()} />
      </MemoryRouter>,
    );

    const passwordInput = screen.getByLabelText('Yönetici şifresi') as HTMLInputElement;
    expect(passwordInput.value).toBe('');
    expect(passwordInput).toHaveAttribute('placeholder', 'Yönetici şifresini gir');
  });

  it('trims valid password, calls verifyAdmin, persists key and confirmation, and unlocks /builder', async () => {
    const user = userEvent.setup();
    clearAdminKey();

    render(
      <MemoryRouter initialEntries={['/builder']}>
        <Routes>
          <Route path="/builder" element={<QuizBuilderPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText('Yönetici şifresi'), '  hsd-secret-2026  ');
    await user.click(screen.getByRole('button', { name: 'Yöneticiyim, Devam Et' }));

    expect(quizApi.verifyAdmin).toHaveBeenCalledWith('hsd-secret-2026');
    expect(await screen.findByRole('heading', { name: 'Quizler' })).toBeInTheDocument();
    expect(isOrganizerConfirmed()).toBe(true);
    expect(getAdminKey()).toBe('hsd-secret-2026');
    expect(window.sessionStorage.getItem('hsd-quizz:organizer-confirmed')).toBe('true');
  });

  it('uses in-memory fallback across /host -> /builder when sessionStorage getItem/setItem/removeItem throw SecurityError', async () => {
    const user = userEvent.setup();
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });

    render(
      <MemoryRouter initialEntries={['/host']}>
        <Routes>
          <Route path="/host" element={<HostGamePage />} />
          <Route path="/builder" element={<QuizBuilderPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(isOrganizerConfirmed()).toBe(false);
    await user.type(screen.getByLabelText('Yönetici şifresi'), 'hsd-secret-2026');
    await user.click(screen.getByRole('button', { name: 'Yöneticiyim, Devam Et' }));
    await waitFor(() => {
      expect(isOrganizerConfirmed()).toBe(true);
    });
    expect(getAdminKey()).toBe('hsd-secret-2026');

    const [headerEditLink] = await screen.findAllByRole('link', { name: 'Quizleri Düzenle' });
    await user.click(headerEditLink);

    expect(
      screen.queryByRole('heading', { name: 'Yönetici Ekranına Geçiyorsun' }),
    ).not.toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Quizler' })).toBeInTheDocument();

    resetOrganizerConfirmation();
    expect(isOrganizerConfirmed()).toBe(false);
    expect(getAdminKey()).toBe('');
  });

  it('preserves in-memory confirmation across /host -> /builder when sessionStorage.setItem throws QuotaExceededError and getItem returns null', async () => {
    const user = userEvent.setup();
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => null);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });

    render(
      <MemoryRouter initialEntries={['/host']}>
        <Routes>
          <Route path="/host" element={<HostGamePage />} />
          <Route path="/builder" element={<QuizBuilderPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText('Yönetici şifresi'), 'hsd-secret-2026');
    await user.click(screen.getByRole('button', { name: 'Yöneticiyim, Devam Et' }));
    await waitFor(() => {
      expect(isOrganizerConfirmed()).toBe(true);
    });

    const [headerEditLink] = await screen.findAllByRole('link', { name: 'Quizleri Düzenle' });
    await user.click(headerEditLink);

    expect(
      screen.queryByRole('heading', { name: 'Yönetici Ekranına Geçiyorsun' }),
    ).not.toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Quizler' })).toBeInTheDocument();

    resetOrganizerConfirmation();
    expect(isOrganizerConfirmed()).toBe(false);
    expect(getAdminKey()).toBe('');
  });
});
