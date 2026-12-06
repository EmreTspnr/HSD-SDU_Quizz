import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HostGamePage } from '@/features/host-game/pages/HostGamePage';
import { useHostStore } from '@/features/host-game/store/useHostStore';
import { QuizBuilderPage } from '@/features/quiz-builder/pages/QuizBuilderPage';
import { quizApi } from '@/services/api/quizApi';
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
  });
});
