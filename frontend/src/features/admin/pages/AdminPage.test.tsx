import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetHostedGame } from '@/features/host-game/services/hostSocket';
import { useHostStore } from '@/features/host-game/store/useHostStore';
import { getAdminKey } from '@/services/api/adminAuth';
import { quizApi } from '@/services/api/quizApi';
import type { QuizSummary } from '@/shared/contracts';
import { isOrganizerConfirmed, resetOrganizerConfirmation } from '@/shared/ui';
import { AdminPage } from './AdminPage';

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

function renderAdminPage(initialEntry = '/admin') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/" element={<h1>Ana Sayfa</h1>} />
        <Route path="/play" element={<h1>Oyuncu Ekranı</h1>} />
        <Route path="/admin" element={<AdminPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('AdminPage', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    resetOrganizerConfirmation();
    useHostStore.getState().reset();
    vi.clearAllMocks();
    vi.mocked(quizApi.verifyAdmin).mockResolvedValue({ authenticated: true });
    vi.mocked(quizApi.list).mockResolvedValue(MOCK_QUIZZES);
  });

  afterEach(() => {
    window.sessionStorage.clear();
    resetOrganizerConfirmation();
    useHostStore.getState().reset();
  });

  it('blocks access behind OrganizerGate before auth, hides tabs, and never calls quizApi.list()', () => {
    useHostStore.getState().setRoomCreated({
      pin: '482910',
      quizId: 'quiz_1',
      quizTitle: 'HSD Bulut Bilişim',
      totalQuestions: 5,
    });

    renderAdminPage();

    expect(
      screen.getByRole('heading', { name: 'Yönetici Ekranına Geçiyorsun' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Host' })).not.toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Quiz Builder' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Kilitle' })).not.toBeInTheDocument();
    expect(quizApi.list).not.toHaveBeenCalled();
  });

  it('keeps tabs locked on empty, 401, or 503 verification failure', async () => {
    const user = userEvent.setup();
    renderAdminPage();

    await user.click(screen.getByRole('button', { name: 'Yöneticiyim, Devam Et' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Bu alan yönetici şifresiyle korunuyor',
    );
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    expect(quizApi.verifyAdmin).not.toHaveBeenCalled();

    vi.mocked(quizApi.verifyAdmin).mockRejectedValueOnce({ response: { status: 401 } });
    await user.type(screen.getByLabelText('Yönetici şifresi'), 'yanlis');
    await user.click(screen.getByRole('button', { name: 'Yöneticiyim, Devam Et' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Yönetici şifresi hatalı');
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();

    vi.mocked(quizApi.verifyAdmin).mockRejectedValueOnce({ response: { status: 503 } });
    await user.clear(screen.getByLabelText('Yönetici şifresi'));
    await user.type(screen.getByLabelText('Yönetici şifresi'), 'herhangi');
    await user.click(screen.getByRole('button', { name: 'Yöneticiyim, Devam Et' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('ADMIN_KEY');
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    expect(quizApi.list).not.toHaveBeenCalled();
  });

  it('unlocks Host and Quiz Builder tabs on valid password and supports full tab workflows', async () => {
    const user = userEvent.setup();
    renderAdminPage();

    await user.type(screen.getByLabelText('Yönetici şifresi'), 'hsd-secret-2026');
    await user.click(screen.getByRole('button', { name: 'Yöneticiyim, Devam Et' }));

    expect(quizApi.verifyAdmin).toHaveBeenCalledWith('hsd-secret-2026');
    expect(isOrganizerConfirmed()).toBe(true);

    const hostTab = await screen.findByRole('tab', { name: 'Host' });
    const builderTab = screen.getByRole('tab', { name: 'Quiz Builder' });
    expect(hostTab).toHaveAttribute('aria-selected', 'true');
    expect(builderTab).toHaveAttribute('aria-selected', 'false');
    expect(await screen.findByRole('heading', { name: 'Oda Aç' })).toBeInTheDocument();
    expect(await screen.findByText('HSD Bulut Bilişim')).toBeInTheDocument();

    // "Quizleri Düzenle" inside Host tab switches to Quiz Builder tab
    await user.click(screen.getByRole('button', { name: 'Quizleri Düzenle' }));
    expect(builderTab).toHaveAttribute('aria-selected', 'true');
    expect(hostTab).toHaveAttribute('aria-selected', 'false');
    expect(await screen.findByRole('heading', { name: 'Quizler' })).toBeInTheDocument();
    expect(await screen.findByText('Web Güvenliği')).toBeInTheDocument();

    // Clicking "Başlat" on second quiz switches back to Host tab with quiz_2 selected
    const launchButtons = screen.getAllByRole('button', { name: 'Başlat' });
    await user.click(launchButtons[1]);
    expect(hostTab).toHaveAttribute('aria-selected', 'true');
    expect(await screen.findByRole('heading', { name: 'Oda Aç' })).toBeInTheDocument();
    const webSecCard = (await screen.findByText('Web Güvenliği')).closest('button');
    expect(webSecCard).toHaveAttribute('aria-pressed', 'true');
  });

  it('switches from Host podium "Quizlere Dön" to Quiz Builder tab and resets hosted game', async () => {
    const user = userEvent.setup();
    renderAdminPage();

    await user.type(screen.getByLabelText('Yönetici şifresi'), 'hsd-secret-2026');
    await user.click(screen.getByRole('button', { name: 'Yöneticiyim, Devam Et' }));
    await screen.findByRole('heading', { name: 'Oda Aç' });

    useHostStore.getState().finishGame({
      podium: [{ id: 'p1', nickname: 'Ada', score: 1500, streak: 2 }],
      leaderboard: [{ id: 'p1', nickname: 'Ada', score: 1500, streak: 2 }],
    });

    expect(await screen.findByRole('heading', { name: 'Final Podyumu' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Quizlere Dön' }));
    expect(resetHostedGame).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('tab', { name: 'Quiz Builder' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(await screen.findByRole('heading', { name: 'Quizler' })).toBeInTheDocument();
  });

  it('locks back to OrganizerGate on mid-session 401/503 and when clicking "Kilitle"', async () => {
    const user = userEvent.setup();
    renderAdminPage();

    await user.type(screen.getByLabelText('Yönetici şifresi'), 'hsd-secret-2026');
    await user.click(screen.getByRole('button', { name: 'Yöneticiyim, Devam Et' }));
    await screen.findByRole('heading', { name: 'Oda Aç' });

    // Mid-session 401 on refresh locks back to OrganizerGate
    vi.mocked(quizApi.list).mockRejectedValueOnce({ response: { status: 401 } });
    await user.click(screen.getByRole('button', { name: 'Yenile' }));

    expect(
      await screen.findByRole('heading', { name: 'Yönetici Ekranına Geçiyorsun' }),
    ).toBeInTheDocument();
    expect(isOrganizerConfirmed()).toBe(false);
    expect(getAdminKey()).toBe('');

    // Re-authenticate, then click "Kilitle"
    vi.mocked(quizApi.list).mockResolvedValueOnce(MOCK_QUIZZES);
    await user.type(screen.getByLabelText('Yönetici şifresi'), 'hsd-secret-2026');
    await user.click(screen.getByRole('button', { name: 'Yöneticiyim, Devam Et' }));
    await screen.findByRole('heading', { name: 'Oda Aç' });

    await user.click(screen.getByRole('button', { name: 'Kilitle' }));
    await waitFor(() => {
      expect(resetHostedGame).toHaveBeenCalled();
    });
    expect(
      screen.getByRole('heading', { name: 'Yönetici Ekranına Geçiyorsun' }),
    ).toBeInTheDocument();
    expect(isOrganizerConfirmed()).toBe(false);
    expect(getAdminKey()).toBe('');
  });
});
