import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { joinRoom, leaveGame } from '../services/playerSocket';
import { usePlayerStore } from '../store/usePlayerStore';
import { PlayerGamePage } from './PlayerGamePage';

vi.mock('../services/playerSocket', () => ({
  joinRoom: vi.fn(),
  resumePlayerSession: vi.fn(),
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

function renderPlayerRoutes(initialEntry = '/play') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/" element={<h1>Ana Sayfa</h1>} />
        <Route path="/play" element={<PlayerGamePage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('PlayerGamePage back navigation and header', () => {
  beforeEach(() => {
    window.localStorage.clear();
    usePlayerStore.getState().reset();
    vi.clearAllMocks();
  });

  afterEach(() => {
    window.localStorage.clear();
    usePlayerStore.getState().reset();
  });

  it('shows "Geri" on JoinForm and navigates to /', async () => {
    const user = userEvent.setup();
    renderPlayerRoutes('/play');

    const backLink = screen.getByRole('link', { name: 'Geri' });
    expect(backLink).toHaveAttribute('href', '/');

    await user.click(backLink);

    expect(leaveGame).not.toHaveBeenCalled();
    expect(screen.getByRole('heading', { name: 'Ana Sayfa' })).toBeInTheDocument();
  });

  it('hides "Geri" during reconnecting state', () => {
    usePlayerStore.getState().setReconnecting();
    renderPlayerRoutes('/play');

    expect(screen.getByRole('heading', { name: 'Yeniden bağlanılıyor…' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Geri' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Geri' })).not.toBeInTheDocument();
  });

  it('hides "Geri" during LOBBY phase', () => {
    usePlayerStore.getState().setJoined({
      pin: '482910',
      playerId: 'player_1',
      nickname: 'Ada',
      quizTitle: 'HSD Quiz',
      reconnectToken: 'tok_1',
    });
    renderPlayerRoutes('/play');

    expect(screen.getByRole('heading', { name: 'Adın ekranda!' })).toBeInTheDocument();
    expect(screen.getByText('Ada')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Geri' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Geri' })).not.toBeInTheDocument();
  });

  it('hides "Geri" and shows nickname in header during QUESTION_ACTIVE phase', () => {
    const store = usePlayerStore.getState();
    store.setJoined({
      pin: '482910',
      playerId: 'player_1',
      nickname: 'HeaderAda',
      quizTitle: 'HSD Quiz',
      reconnectToken: 'tok_1',
    });
    store.startQuestion({
      questionIndex: 0,
      totalQuestions: 3,
      text: 'Test sorusu?',
      durationSec: 20,
      startedAt: Date.now(),
      options: [
        { id: 'A', text: 'Seçenek A' },
        { id: 'B', text: 'Seçenek B' },
        { id: 'C', text: 'Seçenek C' },
        { id: 'D', text: 'Seçenek D' },
      ],
    });
    renderPlayerRoutes('/play');

    const header = screen.getByAltText('HSD - Huawei Student Developers').closest('header')!;
    expect(within(header).getByText('HeaderAda')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Geri' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Geri' })).not.toBeInTheDocument();
  });

  it('hides "Geri" and shows nickname in header during QUESTION_RESULT phase', () => {
    const store = usePlayerStore.getState();
    store.setJoined({
      pin: '482910',
      playerId: 'player_1',
      nickname: 'HeaderAda',
      quizTitle: 'HSD Quiz',
      reconnectToken: 'tok_1',
    });
    store.startQuestion({
      questionIndex: 0,
      totalQuestions: 3,
      text: 'Test sorusu?',
      durationSec: 20,
      startedAt: Date.now(),
      options: [
        { id: 'A', text: 'Seçenek A' },
        { id: 'B', text: 'Seçenek B' },
        { id: 'C', text: 'Seçenek C' },
        { id: 'D', text: 'Seçenek D' },
      ],
    });
    store.endQuestion({
      questionIndex: 0,
      correctOptionId: 'A',
      optionCounts: { A: 1, B: 0, C: 0, D: 0 },
      leaderboard: [],
    });
    store.setQuestionResult({
      isCorrect: true,
      earnedPoints: 900,
      totalScore: 900,
      rank: 1,
      streak: 1,
    });
    renderPlayerRoutes('/play');

    const header = screen.getByAltText('HSD - Huawei Student Developers').closest('header')!;
    expect(within(header).getByText('HeaderAda')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Geri' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Geri' })).not.toBeInTheDocument();
  });

  it('shows "Geri" on GAME_OVER, hides header nickname, calls leaveGame(), and navigates to /', async () => {
    const user = userEvent.setup();
    const store = usePlayerStore.getState();
    store.setJoined({
      pin: '482910',
      playerId: 'player_1',
      nickname: 'HeaderAda',
      quizTitle: 'HSD Quiz',
      reconnectToken: 'tok_1',
    });
    store.finishGame({
      podium: [{ id: 'player_1', nickname: 'HeaderAda', score: 1800, streak: 2 }],
      leaderboard: [{ id: 'player_1', nickname: 'HeaderAda', score: 1800, streak: 2 }],
    });
    renderPlayerRoutes('/play');

    const header = screen.getByAltText('HSD - Huawei Student Developers').closest('header')!;
    expect(within(header).queryByText('HeaderAda')).not.toBeInTheDocument();

    const backLink = screen.getByRole('link', { name: 'Geri' });
    expect(backLink).toHaveAttribute('href', '/');

    await user.click(backLink);

    expect(leaveGame).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('heading', { name: 'Ana Sayfa' })).toBeInTheDocument();
  });

  it('shows "Geri" on closed room screen, calls leaveGame(), and navigates to /', async () => {
    const user = userEvent.setup();
    const store = usePlayerStore.getState();
    store.setJoined({
      pin: '482910',
      playerId: 'player_1',
      nickname: 'HeaderAda',
      quizTitle: 'HSD Quiz',
      reconnectToken: 'tok_1',
    });
    store.closeRoom('HOST_LEFT');
    renderPlayerRoutes('/play');

    expect(screen.getByRole('heading', { name: 'Oyun sona erdi' })).toBeInTheDocument();

    const backLink = screen.getByRole('link', { name: 'Geri' });
    expect(backLink).toHaveAttribute('href', '/');

    await user.click(backLink);

    expect(leaveGame).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('heading', { name: 'Ana Sayfa' })).toBeInTheDocument();
  });
});
