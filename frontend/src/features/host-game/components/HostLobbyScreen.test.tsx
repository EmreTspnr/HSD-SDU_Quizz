import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useHostStore } from '../store/useHostStore';
import { HostLobbyScreen } from './HostLobbyScreen';

vi.mock('../services/hostSocket', () => ({
  startHostedGame: vi.fn(),
  resetHostedGame: vi.fn(),
}));

describe('HostLobbyScreen', () => {
  beforeEach(() => {
    useHostStore.getState().reset();
  });

  afterEach(() => {
    useHostStore.getState().reset();
  });

  it('encodes the active room PIN in the lobby QR code URL while keeping manual join URL bare', () => {
    useHostStore.getState().setRoomCreated({
      pin: '482910',
      quizId: 'quiz_01',
      quizTitle: 'HSD Genel Kültür',
      totalQuestions: 10,
    });

    render(<HostLobbyScreen />);

    const expectedBareUrl = `${window.location.origin}/play`;
    const expectedQrUrl = `${expectedBareUrl}?pin=482910`;

    const qrImg = screen.getByRole('img', { name: `Katılım QR kodu: ${expectedQrUrl}` });
    expect(qrImg).toBeInTheDocument();
    expect(qrImg.querySelector('title')).toHaveTextContent(`Katılım QR kodu: ${expectedQrUrl}`);

    const manualUrlSpan = screen.getByText(expectedBareUrl);
    expect(manualUrlSpan).toBeInTheDocument();
    expect(manualUrlSpan.textContent).not.toContain('?pin=');

    expect(screen.getByRole('heading', { name: '482 910' })).toBeInTheDocument();
  });

  it('preserves leading zeros in the lobby QR code URL', () => {
    useHostStore.getState().setRoomCreated({
      pin: '007123',
      quizId: 'quiz_02',
      quizTitle: 'Bulut Bilişim',
      totalQuestions: 5,
    });

    render(<HostLobbyScreen />);

    const expectedQrUrl = `${window.location.origin}/play?pin=007123`;
    expect(
      screen.getByRole('img', { name: `Katılım QR kodu: ${expectedQrUrl}` }),
    ).toBeInTheDocument();
  });
});
