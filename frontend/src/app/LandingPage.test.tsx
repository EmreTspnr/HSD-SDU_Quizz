import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { quizApi } from '@/services/api/quizApi';
import { LandingPage } from './LandingPage';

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

function LocationPathname() {
  const location = useLocation();
  return <div data-testid="route-pathname">{location.pathname}</div>;
}

function renderLanding(initialEntry = '/') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <LocationPathname />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/play" element={<h1>Oyuncu Ekranı</h1>} />
        <Route path="/admin" element={<h1>Yönetici Paneli</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('LandingPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(quizApi.health).mockResolvedValue({ status: 'ok' });
  });

  it('focuses on player join CTA (/play) and removes prominent Host and Quiz Builder cards', async () => {
    renderLanding();

    const playerLink = screen.getByRole('link', { name: /Oyuncu/i });
    expect(playerLink).toHaveAttribute('href', '/play');
    expect(playerLink).toHaveTextContent('Yarışmaya Katıl');

    expect(screen.queryByRole('heading', { name: 'Host' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Quiz Builder' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Host Ekranını Aç/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Quizleri Düzenle/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/veya yeni bir yarışma yönet/i)).not.toBeInTheDocument();

    expect(await screen.findByRole('status')).toHaveTextContent('Sunucu hazır');
  });

  it('renders subtle left-corner "Yönetici" button that navigates to /admin', async () => {
    const user = userEvent.setup();
    renderLanding();

    const adminLink = screen.getByRole('link', { name: 'Yönetici' });
    expect(adminLink).toHaveAttribute('href', '/admin');
    expect(adminLink.parentElement?.className).toContain('justify-start');

    await user.click(adminLink);

    expect(screen.getByTestId('route-pathname')).toHaveTextContent('/admin');
    expect(screen.getByRole('heading', { name: 'Yönetici Paneli' })).toBeInTheDocument();
  });

  it('navigates to /play when clicking the player CTA', async () => {
    const user = userEvent.setup();
    renderLanding();

    await user.click(screen.getByRole('link', { name: /Oyuncu/i }));

    expect(screen.getByTestId('route-pathname')).toHaveTextContent('/play');
    expect(screen.getByRole('heading', { name: 'Oyuncu Ekranı' })).toBeInTheDocument();
  });

  it('shows unavailable status when backend health check fails', async () => {
    vi.mocked(quizApi.health).mockRejectedValueOnce(new Error('Connection refused'));
    renderLanding();

    expect(await screen.findByRole('status')).toHaveTextContent('Sunucuya ulaşılamıyor');
  });
});
