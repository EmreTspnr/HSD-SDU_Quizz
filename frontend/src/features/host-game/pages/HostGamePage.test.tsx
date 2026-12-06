import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { quizApi } from '@/services/api/quizApi';
import type { QuizSummary } from '@/shared/contracts';
import { isOrganizerConfirmed, resetOrganizerConfirmation } from '@/shared/ui';
import { useHostStore } from '../store/useHostStore';
import { HostGamePage } from './HostGamePage';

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

vi.mock('../services/hostSocket', () => ({
  createHostRoom: vi.fn(),
  startHostedGame: vi.fn(),
  endCurrentQuestion: vi.fn(),
  goToNextQuestion: vi.fn(),
  resetHostedGame: vi.fn(),
}));

const MOCK_QUIZZES: QuizSummary[] = [
  {
    id: 'quiz_1',
    title: 'HSD Bulut Bilişim',
    description: 'Temel bulut soruları',
    questionCount: 5,
  },
  {
    id: 'quiz_2',
    title: 'Web Güvenliği',
    description: 'HTTP ve CORS temelleri',
    questionCount: 3,
  },
];

function LocationDisplay() {
  const location = useLocation();
  return (
    <output data-testid="route-location">
      {JSON.stringify({ pathname: location.pathname, state: location.state })}
    </output>
  );
}

function renderHostRoutes(initialEntry: string | { pathname: string; state?: unknown } = '/host') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <LocationDisplay />
      <Routes>
        <Route path="/" element={<h1>Ana Sayfa</h1>} />
        <Route path="/play" element={<h1>Oyuncu Ekranı</h1>} />
        <Route path="/host" element={<HostGamePage />} />
        <Route path="/builder" element={<h1>Builder Hedefi</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

function getRecordedLocation(): { pathname: string; state: unknown } {
  return JSON.parse(screen.getByTestId('route-location').textContent || '{}');
}

describe('HostGamePage', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    resetOrganizerConfirmation();
    useHostStore.getState().reset();
    vi.clearAllMocks();
    vi.mocked(quizApi.list).mockResolvedValue(MOCK_QUIZZES);
  });

  afterEach(() => {
    window.sessionStorage.clear();
    resetOrganizerConfirmation();
    useHostStore.getState().reset();
  });

  it('renders OrganizerGate on unconfirmed /host, hides header builder link, and does not fetch quizzes', () => {
    renderHostRoutes('/host');

    expect(
      screen.getByRole('heading', { name: 'Yönetici Ekranına Geçiyorsun' }),
    ).toBeInTheDocument();
    expect(quizApi.list).not.toHaveBeenCalled();

    expect(screen.queryByRole('link', { name: 'Quizleri Düzenle' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Oda Aç' })).not.toBeInTheDocument();

    const backLink = screen.getByRole('link', { name: 'Geri' });
    expect(backLink).toHaveAttribute('href', '/');

    const playerLink = screen.getByRole('link', { name: 'Oyuncu Ekranına Git' });
    expect(playerLink).toHaveAttribute('href', '/play');

    expect(
      screen.getByRole('button', { name: 'Yöneticiyim, Devam Et' }),
    ).toBeInTheDocument();
  });

  it('navigates to / or /play from OrganizerGate actions on /host', async () => {
    const user = userEvent.setup();
    const { unmount } = renderHostRoutes('/host');

    await user.click(screen.getByRole('link', { name: 'Geri' }));
    expect(getRecordedLocation().pathname).toBe('/');
    expect(screen.getByRole('heading', { name: 'Ana Sayfa' })).toBeInTheDocument();

    unmount();
    renderHostRoutes('/host');

    await user.click(screen.getByRole('link', { name: 'Oyuncu Ekranına Git' }));
    expect(getRecordedLocation().pathname).toBe('/play');
    expect(screen.getByRole('heading', { name: 'Oyuncu Ekranı' })).toBeInTheDocument();
  });

  it('fetches quizzes and unlocks HostSetupScreen with consistent "Quizleri Düzenle" actions after confirmation', async () => {
    const user = userEvent.setup();
    renderHostRoutes('/host');

    await user.click(screen.getByRole('button', { name: 'Yöneticiyim, Devam Et' }));

    await waitFor(() => {
      expect(quizApi.list).toHaveBeenCalledTimes(1);
    });

    expect(isOrganizerConfirmed()).toBe(true);
    expect(window.sessionStorage.getItem('hsd-quizz:organizer-confirmed')).toBe('true');

    expect(screen.getByRole('heading', { name: 'Oda Aç' })).toBeInTheDocument();
    expect(await screen.findByText('HSD Bulut Bilişim')).toBeInTheDocument();

    const editLinks = screen.getAllByRole('link', { name: 'Quizleri Düzenle' });
    expect(editLinks).toHaveLength(2);

    for (const link of editLinks) {
      expect(link).toHaveAttribute('href', '/builder');
      expect(link.querySelector('svg')).not.toBeNull();
      expect(link.querySelector('.lucide-plus')).toBeNull();
    }

    expect(screen.queryByText(/Yeni Quiz Yaz/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Quiz Oluşturucu/i)).not.toBeInTheDocument();
  });

  it('navigates to /builder with state { from: "/host" } from header "Quizleri Düzenle" link', async () => {
    const user = userEvent.setup();
    renderHostRoutes('/host');

    await user.click(screen.getByRole('button', { name: 'Yöneticiyim, Devam Et' }));
    await screen.findByText('HSD Bulut Bilişim');

    const [headerEditLink] = screen.getAllByRole('link', { name: 'Quizleri Düzenle' });
    await user.click(headerEditLink);

    expect(getRecordedLocation()).toEqual({
      pathname: '/builder',
      state: { from: '/host' },
    });
    expect(screen.getByRole('heading', { name: 'Builder Hedefi' })).toBeInTheDocument();
  });

  it('navigates to /builder with state { from: "/host" } from HostSetupScreen "Quizleri Düzenle" link', async () => {
    const user = userEvent.setup();
    renderHostRoutes('/host');

    await user.click(screen.getByRole('button', { name: 'Yöneticiyim, Devam Et' }));
    await screen.findByText('HSD Bulut Bilişim');

    const [, setupEditLink] = screen.getAllByRole('link', { name: 'Quizleri Düzenle' });
    await user.click(setupEditLink);

    expect(getRecordedLocation()).toEqual({
      pathname: '/builder',
      state: { from: '/host' },
    });
    expect(screen.getByRole('heading', { name: 'Builder Hedefi' })).toBeInTheDocument();
  });

  it('navigates to / when clicking "Geri" on HostSetupScreen', async () => {
    const user = userEvent.setup();
    renderHostRoutes('/host');

    await user.click(screen.getByRole('button', { name: 'Yöneticiyim, Devam Et' }));
    await screen.findByRole('heading', { name: 'Oda Aç' });

    await user.click(screen.getByRole('link', { name: 'Geri' }));

    expect(getRecordedLocation().pathname).toBe('/');
    expect(screen.getByRole('heading', { name: 'Ana Sayfa' })).toBeInTheDocument();
  });

  it('persists confirmation across /host re-mounts and resets cleanly via resetOrganizerConfirmation()', async () => {
    const user = userEvent.setup();
    const { unmount } = renderHostRoutes('/host');

    await user.click(screen.getByRole('button', { name: 'Yöneticiyim, Devam Et' }));
    await screen.findByRole('heading', { name: 'Oda Aç' });

    unmount();
    renderHostRoutes('/host');

    expect(
      screen.queryByRole('heading', { name: 'Yönetici Ekranına Geçiyorsun' }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Oda Aç' })).toBeInTheDocument();

    resetOrganizerConfirmation();
    expect(isOrganizerConfirmed()).toBe(false);
    expect(window.sessionStorage.getItem('hsd-quizz:organizer-confirmed')).toBeNull();
  });

  it('bypasses OrganizerGate when an active game phase is already running in useHostStore', () => {
    useHostStore.getState().setRoomCreated({
      pin: '482910',
      quizId: 'quiz_1',
      quizTitle: 'HSD Bulut Bilişim',
      totalQuestions: 5,
    });

    renderHostRoutes('/host');

    expect(
      screen.queryByRole('heading', { name: 'Yönetici Ekranına Geçiyorsun' }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '482 910' })).toBeInTheDocument();
    expect(quizApi.list).not.toHaveBeenCalled();
  });
});
