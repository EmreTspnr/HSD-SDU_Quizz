import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HostGamePage } from '@/features/host-game/pages/HostGamePage';
import { useHostStore } from '@/features/host-game/store/useHostStore';
import { QuizBuilderPage } from '@/features/quiz-builder/pages/QuizBuilderPage';
import { quizApi } from '@/services/api/quizApi';
import { clearAdminKey, getAdminKey } from '@/services/api/adminAuth';
import { isOrganizerConfirmed, resetOrganizerConfirmation } from './OrganizerGate';

vi.mock('@/services/api/quizApi', () => ({
  quizApi: {
    health: vi.fn(),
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

describe('OrganizerGate storage fallback boundaries', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.sessionStorage.clear();
    resetOrganizerConfirmation();
    useHostStore.getState().reset();
    vi.mocked(quizApi.list).mockResolvedValue([]);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    window.sessionStorage.clear();
    resetOrganizerConfirmation();
    useHostStore.getState().reset();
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
    await user.click(screen.getByRole('button', { name: 'Yöneticiyim, Devam Et' }));
    expect(isOrganizerConfirmed()).toBe(true);

    const [headerEditLink] = screen.getAllByRole('link', { name: 'Quizleri Düzenle' });
    await user.click(headerEditLink);

    expect(
      screen.queryByRole('heading', { name: 'Yönetici Ekranına Geçiyorsun' }),
    ).not.toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Quizler' })).toBeInTheDocument();

    resetOrganizerConfirmation();
    expect(isOrganizerConfirmed()).toBe(false);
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

    await user.click(screen.getByRole('button', { name: 'Yöneticiyim, Devam Et' }));
    expect(isOrganizerConfirmed()).toBe(true);

    const [headerEditLink] = screen.getAllByRole('link', { name: 'Quizleri Düzenle' });
    await user.click(headerEditLink);

    expect(
      screen.queryByRole('heading', { name: 'Yönetici Ekranına Geçiyorsun' }),
    ).not.toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Quizler' })).toBeInTheDocument();

    resetOrganizerConfirmation();
    expect(isOrganizerConfirmed()).toBe(false);
    expect(getAdminKey()).toBe('');
  });

  it('rejects wrong admin key on HTTP 401, clears saved key, and focuses password input', async () => {
    const user = userEvent.setup();
    vi.mocked(quizApi.list).mockRejectedValueOnce({ response: { status: 401 } });

    render(
      <MemoryRouter initialEntries={['/builder']}>
        <Routes>
          <Route path="/builder" element={<QuizBuilderPage />} />
        </Routes>
      </MemoryRouter>,
    );

    const passwordInput = screen.getByLabelText('Yönetici şifresi');
    await user.type(passwordInput, 'yanlis-sifre');
    await user.click(screen.getByRole('button', { name: 'Yöneticiyim, Devam Et' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Yönetici şifresi hatalı. Lütfen tekrar dene.',
    );
    expect(isOrganizerConfirmed()).toBe(false);
    expect(getAdminKey()).toBe('');
    expect(passwordInput).toHaveFocus();
  });

  it('stores valid admin key and unlocks /builder when backend accepts X-Admin-Key', async () => {
    const user = userEvent.setup();
    clearAdminKey();
    vi.mocked(quizApi.list).mockResolvedValue([]);

    render(
      <MemoryRouter initialEntries={['/builder']}>
        <Routes>
          <Route path="/builder" element={<QuizBuilderPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText('Yönetici şifresi'), 'hsd-secret-2026');
    await user.click(screen.getByRole('button', { name: 'Yöneticiyim, Devam Et' }));

    expect(await screen.findByRole('heading', { name: 'Quizler' })).toBeInTheDocument();
    expect(isOrganizerConfirmed()).toBe(true);
    expect(getAdminKey()).toBe('hsd-secret-2026');
  });
});
