import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { joinRoom } from '../services/playerSocket';
import { usePlayerStore } from '../store/usePlayerStore';
import { PlayerGamePage } from './PlayerGamePage';

vi.mock('../services/playerSocket', () => ({
  joinRoom: vi.fn(),
  resumePlayerSession: vi.fn(),
  createTestRoom: vi.fn(),
  startTestGame: vi.fn(),
  nextTestQuestion: vi.fn(),
  leaveGame: vi.fn(),
  submitAnswer: vi.fn(),
  isQuestionTimeUp: vi.fn(() => false),
  continueInThisTab: vi.fn(),
}));

function renderPlayerPage(initialEntry: string) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <PlayerGamePage />
    </MemoryRouter>,
  );
}

describe('PlayerGamePage', () => {
  beforeEach(() => {
    window.localStorage.clear();
    usePlayerStore.getState().reset();
    vi.clearAllMocks();
  });

  afterEach(() => {
    window.localStorage.clear();
    usePlayerStore.getState().reset();
  });

  it('pre-fills PIN, focuses nickname with no initial errors, and submits valid nickname on QR open', async () => {
    const user = userEvent.setup();
    renderPlayerPage('/play?pin=482910');

    const pinInput = screen.getByLabelText("Oyun PIN'i");
    const nicknameInput = screen.getByLabelText('Takma ad');

    expect(pinInput).toHaveValue('482910');
    expect(nicknameInput).toHaveFocus();
    expect(screen.queryByRole('alert')).toBeEmptyDOMElement();
    expect(document.getElementById('join-pin-error')).not.toBeInTheDocument();
    expect(document.getElementById('join-nickname-error')).not.toBeInTheDocument();

    await user.type(nicknameInput, '  Selim  ');
    await user.click(screen.getByRole('button', { name: 'Katıl' }));

    expect(joinRoom).toHaveBeenCalledTimes(1);
    expect(joinRoom).toHaveBeenCalledWith('482910', 'Selim');
  });

  it('preserves leading zeros when pre-filling PIN from QR URL', async () => {
    const user = userEvent.setup();
    renderPlayerPage('/play?pin=007123');

    const pinInput = screen.getByLabelText("Oyun PIN'i");
    const nicknameInput = screen.getByLabelText('Takma ad');

    expect(pinInput).toHaveValue('007123');
    expect(nicknameInput).toHaveFocus();

    await user.type(nicknameInput, 'Ada');
    await user.click(screen.getByRole('button', { name: 'Katıl' }));

    expect(joinRoom).toHaveBeenCalledTimes(1);
    expect(joinRoom).toHaveBeenCalledWith('007123', 'Ada');
  });

  it('shows nickname validation error and keeps focus on nickname when submitting invalid nickname on QR open', async () => {
    const user = userEvent.setup();
    renderPlayerPage('/play?pin=482910');

    const pinInput = screen.getByLabelText("Oyun PIN'i");
    const nicknameInput = screen.getByLabelText('Takma ad');

    await user.type(nicknameInput, 'A');
    await user.click(screen.getByRole('button', { name: 'Katıl' }));

    expect(joinRoom).not.toHaveBeenCalled();
    expect(pinInput).toHaveValue('482910');
    expect(screen.getByText('Takma ad 2-20 karakter olmalı.')).toBeInTheDocument();
    expect(nicknameInput).toHaveFocus();
  });

  it('allows editing a pre-filled PIN without stealing focus back to nickname', async () => {
    const user = userEvent.setup();
    renderPlayerPage('/play?pin=482910');

    const pinInput = screen.getByLabelText("Oyun PIN'i");
    const nicknameInput = screen.getByLabelText('Takma ad');

    expect(nicknameInput).toHaveFocus();

    await user.click(pinInput);
    expect(pinInput).toHaveFocus();

    await user.keyboard('{Backspace}{Backspace}99');
    expect(pinInput).toHaveValue('482999');
    expect(pinInput).toHaveFocus();
    expect(nicknameInput).not.toHaveFocus();

    await user.type(nicknameInput, 'Can');
    await user.click(screen.getByRole('button', { name: 'Katıl' }));

    expect(joinRoom).toHaveBeenCalledWith('482999', 'Can');
  });

  it('shows PIN error and focuses PIN if pre-filled PIN is shortened and submitted', async () => {
    const user = userEvent.setup();
    renderPlayerPage('/play?pin=482910');

    const pinInput = screen.getByLabelText("Oyun PIN'i");
    const nicknameInput = screen.getByLabelText('Takma ad');

    await user.click(pinInput);
    await user.keyboard('{Backspace}');
    expect(pinInput).toHaveValue('48291');

    await user.type(nicknameInput, 'Selim');
    await user.click(screen.getByRole('button', { name: 'Katıl' }));

    expect(joinRoom).not.toHaveBeenCalled();
    expect(screen.getByText('PIN 6 haneli olmalı.')).toBeInTheDocument();
    expect(pinInput).toHaveFocus();
  });

  it.each(['/play', '/play?pin=', '/play?pin=abc', '/play?pin=12345', '/play?pin=1234567', '/play?PIN=482910'])(
    'leaves PIN empty, skips nickname auto-focus, and supports manual entry for %s',
    async (entry) => {
      const user = userEvent.setup();
      renderPlayerPage(entry);

      const pinInput = screen.getByLabelText("Oyun PIN'i");
      const nicknameInput = screen.getByLabelText('Takma ad');

      expect(pinInput).toHaveValue('');
      expect(nicknameInput).not.toHaveFocus();
      expect(screen.queryByRole('alert')).toBeEmptyDOMElement();
      expect(document.getElementById('join-pin-error')).not.toBeInTheDocument();
      expect(document.getElementById('join-nickname-error')).not.toBeInTheDocument();

      await user.type(pinInput, '654321');
      expect(pinInput).toHaveValue('654321');
      expect(pinInput).toHaveFocus();

      await user.type(nicknameInput, 'Deniz');
      await user.click(screen.getByRole('button', { name: 'Katıl' }));

      expect(joinRoom).toHaveBeenCalledTimes(1);
      expect(joinRoom).toHaveBeenCalledWith('654321', 'Deniz');
    },
  );

  it('does not let expired session pinSuggestion overwrite a valid QR pin', () => {
    usePlayerStore.getState().setRejoinFailed('Oturum süresi doldu.', '999888');

    renderPlayerPage('/play?pin=482910');

    expect(screen.getByLabelText("Oyun PIN'i")).toHaveValue('482910');
    expect(usePlayerStore.getState().pinSuggestion).toBeNull();
  });

  it('applies expired session pinSuggestion on bare /play', () => {
    usePlayerStore.getState().setRejoinFailed('Oturum süresi doldu.', '999888');

    renderPlayerPage('/play');

    expect(screen.getByLabelText("Oyun PIN'i")).toHaveValue('999888');
    expect(screen.getByLabelText('Takma ad')).not.toHaveFocus();
    expect(usePlayerStore.getState().pinSuggestion).toBeNull();
  });
});
