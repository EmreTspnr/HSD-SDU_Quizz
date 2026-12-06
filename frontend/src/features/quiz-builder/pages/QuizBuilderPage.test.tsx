import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HostGamePage } from '@/features/host-game/pages/HostGamePage';
import { useHostStore } from '@/features/host-game/store/useHostStore';
import { quizApi } from '@/services/api/quizApi';
import type { Quiz, QuizSummary } from '@/shared/contracts';
import { confirmOrganizerAccess, isOrganizerConfirmed, resetOrganizerConfirmation } from '@/shared/ui';
import { QuizBuilderPage } from './QuizBuilderPage';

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

const MOCK_QUIZZES: QuizSummary[] = [
  {
    id: 'quiz_1',
    title: 'HSD SDU Genel Kültür',
    description: 'Kampüs ve topluluk soruları',
    questionCount: 4,
  },
];

const MOCK_QUIZ_DETAIL: Quiz = {
  id: 'quiz_1',
  title: 'HSD SDU Genel Kültür',
  description: 'Kampüs ve topluluk soruları',
  createdAt: '2026-12-04T18:00:00Z',
  questions: [
    {
      id: 'q_1',
      text: 'HSD hangi üniversite topluluğudur?',
      durationSec: 20,
      points: 1000,
      options: [
        { id: 'A', text: 'Huawei Student Developers' },
        { id: 'B', text: 'Hyper Software Dept' },
        { id: 'C', text: 'Hardware Study Club' },
        { id: 'D', text: 'Host System Design' },
      ],
      correctOptionId: 'A',
    },
  ],
};

function LocationDisplay() {
  const location = useLocation();
  return <output data-testid="route-pathname">{location.pathname}</output>;
}

function renderBuilderRoutes(
  initialEntry: string | { pathname: string; state?: unknown } = '/builder',
) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <LocationDisplay />
      <Routes>
        <Route path="/" element={<h1>Ana Sayfa</h1>} />
        <Route path="/play" element={<h1>Oyuncu Ekranı</h1>} />
        <Route path="/host" element={<HostGamePage />} />
        <Route path="/builder" element={<QuizBuilderPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('QuizBuilderPage', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    resetOrganizerConfirmation();
    useHostStore.getState().reset();
    vi.clearAllMocks();
    vi.mocked(quizApi.list).mockResolvedValue(MOCK_QUIZZES);
    vi.mocked(quizApi.getById).mockResolvedValue(MOCK_QUIZ_DETAIL);
  });

  afterEach(() => {
    window.sessionStorage.clear();
    resetOrganizerConfirmation();
    useHostStore.getState().reset();
  });

  it('renders OrganizerGate on unconfirmed /builder, hides header host link, and does not call quizApi.list()', () => {
    renderBuilderRoutes('/builder');

    expect(
      screen.getByRole('heading', { name: 'Yönetici Ekranına Geçiyorsun' }),
    ).toBeInTheDocument();
    expect(quizApi.list).not.toHaveBeenCalled();

    expect(screen.queryByRole('link', { name: 'Host Ekranı' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Quizler' })).not.toBeInTheDocument();

    expect(screen.getByRole('link', { name: 'Geri' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Oyuncu Ekranına Git' })).toHaveAttribute(
      'href',
      '/play',
    );
    expect(
      screen.getByRole('button', { name: 'Yöneticiyim, Devam Et' }),
    ).toBeInTheDocument();
  });

  it('immediately triggers quizApi.list() and renders loaded QuizListView when clicking "Yöneticiyim, Devam Et"', async () => {
    const user = userEvent.setup();
    renderBuilderRoutes('/builder');

    await user.click(screen.getByRole('button', { name: 'Yöneticiyim, Devam Et' }));

    await waitFor(() => {
      expect(quizApi.list).toHaveBeenCalledTimes(1);
    });

    expect(await screen.findByRole('heading', { name: 'Quizler' })).toBeInTheDocument();
    expect(await screen.findByText('HSD SDU Genel Kültür')).toBeInTheDocument();
    expect(screen.queryByText('Quizler yükleniyor…')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Host Ekranı' })).toHaveAttribute('href', '/host');
  });

  it('unlocks /host in the same session after confirming on /builder', async () => {
    const user = userEvent.setup();
    renderBuilderRoutes('/builder');

    await user.click(screen.getByRole('button', { name: 'Yöneticiyim, Devam Et' }));
    await screen.findByRole('heading', { name: 'Quizler' });

    expect(isOrganizerConfirmed()).toBe(true);

    await user.click(screen.getByRole('link', { name: 'Host Ekranı' }));

    expect(screen.getByTestId('route-pathname')).toHaveTextContent('/host');
    expect(
      screen.queryByRole('heading', { name: 'Yönetici Ekranına Geçiyorsun' }),
    ).not.toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Oda Aç' })).toBeInTheDocument();
  });

  it('navigates to / when clicking "Geri" on QuizListView opened directly', async () => {
    const user = userEvent.setup();
    confirmOrganizerAccess();
    renderBuilderRoutes('/builder');

    await screen.findByText('HSD SDU Genel Kültür');
    await user.click(screen.getByRole('link', { name: 'Geri' }));

    expect(screen.getByTestId('route-pathname')).toHaveTextContent('/');
    expect(screen.getByRole('heading', { name: 'Ana Sayfa' })).toBeInTheDocument();
  });

  it('navigates to /host when clicking "Geri" on QuizListView opened with state { from: "/host" }', async () => {
    const user = userEvent.setup();
    confirmOrganizerAccess();
    renderBuilderRoutes({ pathname: '/builder', state: { from: '/host' } });

    await screen.findByText('HSD SDU Genel Kültür');
    await user.click(screen.getByRole('link', { name: 'Geri' }));

    expect(screen.getByTestId('route-pathname')).toHaveTextContent('/host');
    expect(await screen.findByRole('heading', { name: 'Oda Aç' })).toBeInTheDocument();
  });

  it('supports /host -> "Quizleri Düzenle" -> /builder -> "Geri" round-trip without re-gating', async () => {
    const user = userEvent.setup();
    renderBuilderRoutes('/host');

    await user.click(screen.getByRole('button', { name: 'Yöneticiyim, Devam Et' }));
    await screen.findByText('HSD SDU Genel Kültür');

    const [headerEditLink] = screen.getAllByRole('link', { name: 'Quizleri Düzenle' });
    await user.click(headerEditLink);

    expect(screen.getByTestId('route-pathname')).toHaveTextContent('/builder');
    expect(
      screen.queryByRole('heading', { name: 'Yönetici Ekranına Geçiyorsun' }),
    ).not.toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Quizler' })).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Geri' }));

    expect(screen.getByTestId('route-pathname')).toHaveTextContent('/host');
    expect(await screen.findByRole('heading', { name: 'Oda Aç' })).toBeInTheDocument();
  });

  it('returns to QuizListView when clicking "Geri" on QuestionEditor', async () => {
    const user = userEvent.setup();
    confirmOrganizerAccess();
    renderBuilderRoutes('/builder');

    await screen.findByText('HSD SDU Genel Kültür');

    await user.click(screen.getByRole('button', { name: 'Yeni Quiz' }));
    expect(screen.getByRole('heading', { name: 'Yeni Quiz' })).toBeInTheDocument();
    expect(screen.getByTestId('route-pathname')).toHaveTextContent('/builder');

    await user.click(screen.getByRole('button', { name: 'Geri' }));
    expect(screen.getByRole('heading', { name: 'Quizler' })).toBeInTheDocument();
    expect(screen.getByTestId('route-pathname')).toHaveTextContent('/builder');

    await user.click(screen.getByRole('button', { name: 'Düzenle' }));
    expect(await screen.findByRole('heading', { name: 'Quizi Düzenle' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Geri' }));
    expect(screen.getByRole('heading', { name: 'Quizler' })).toBeInTheDocument();
  });
});
