import { act, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { usePlayerStore } from '../store/usePlayerStore';
import {
  TOKEN,
  rejoinedFinished,
  rejoinedLobby,
  rejoinedQuestion,
} from '../test/fixtures';
import { PlayerGamePage } from './PlayerGamePage';

vi.mock('../services/playerSocket', () => ({
  joinRoom: vi.fn(),
  resumePlayerSession: vi.fn(),
  leaveGame: vi.fn(),
  submitAnswer: vi.fn(),
  isQuestionTimeUp: vi.fn(() => false),
  continueInThisTab: vi.fn(),
}));

const HOST_LOST = "Host'un bağlantısı koptu, bekleniyor…";
const store = usePlayerStore.getState;

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/play']}>
      <PlayerGamePage />
    </MemoryRouter>,
  );
}

function optionButtons() {
  return within(screen.getByRole('group', { name: 'Şıklar' })).getAllByRole('button');
}

describe('PlayerGamePage: bağlantı uyarıları', () => {
  beforeEach(() => {
    window.localStorage.clear();
    store().reset();
  });

  it('host koptuğunda soru ekranında uyarı çıkar, şıklar açık kalır', () => {
    store().applyRejoined(rejoinedQuestion({ hostConnected: false }), TOKEN);
    renderPage();

    expect(screen.getByText(HOST_LOST)).toBeInTheDocument();
    expect(screen.getByText(/Bu soruyu cevaplamaya devam edebilirsin/)).toBeInTheDocument();
    expect(optionButtons()).toHaveLength(4);
    optionButtons().forEach((button) => expect(button).toBeEnabled());
  });

  it('host geri dönünce (connected: true) uyarı kalkar', () => {
    store().applyRejoined(rejoinedLobby(false), TOKEN);
    renderPage();
    expect(screen.getByText(HOST_LOST)).toBeInTheDocument();
    expect(screen.getByText(/kaldığı yerden devam edecek/)).toBeInTheDocument();

    act(() => store().setHostConnected(true));

    expect(screen.queryByText(HOST_LOST)).not.toBeInTheDocument();
  });

  it('oyuncunun kendi bağlantı sorunu öncelikli: host uyarısı yerine "Yeniden bağlanılıyor"', () => {
    store().applyRejoined(rejoinedQuestion({ hostConnected: false }), TOKEN);
    store().setReconnecting();
    renderPage();

    expect(screen.getByText('Yeniden bağlanılıyor…')).toBeInTheDocument();
    expect(screen.queryByText(HOST_LOST)).not.toBeInTheDocument();
    optionButtons().forEach((button) => expect(button).toBeDisabled());
  });

  it('final ekranında host uyarısı gösterilmez', () => {
    store().applyRejoined(rejoinedFinished(false), TOKEN);
    renderPage();

    expect(screen.getByRole('heading', { name: /Podyumdasın!|Oyun bitti/ })).toBeInTheDocument();
    expect(screen.queryByText(HOST_LOST)).not.toBeInTheDocument();
  });
});
