import { beforeEach, describe, expect, it } from 'vitest';
import { usePlayerStore } from './usePlayerStore';
import {
  QUESTION,
  TOKEN,
  rejoinedLobby,
  rejoinedQuestion,
  rejoinedResult,
} from '../test/fixtures';

const store = usePlayerStore.getState;

describe('usePlayerStore: yeniden bağlanma', () => {
  beforeEach(() => {
    store().reset();
  });

  it('QUESTION_RESULT: cevaplamışsa soru, seçilen şık ve "answered" durumu yüklenir', () => {
    store().applyRejoined(rejoinedResult(), TOKEN);

    const state = store();
    expect(state.phase).toBe('QUESTION_RESULT');
    expect(state.currentQuestion).toEqual(QUESTION);
    expect(state.answerStatus).toBe('answered');
    expect(state.selectedOption).toBe('A');
    expect(state.correctOptionId).toBe('B');
    expect(state.lastResult?.isCorrect).toBe(false);
  });

  it('QUESTION_RESULT: cevaplamamışsa seçili şık yok, durum "idle"', () => {
    store().applyRejoined(rejoinedResult({ hasAnswered: false, answeredOptionId: null }), TOKEN);

    expect(store().answerStatus).toBe('idle');
    expect(store().selectedOption).toBeNull();
    expect(store().currentQuestion).toEqual(QUESTION);
  });

  it('QUESTION_RESULT: önceki sorudan kalan yerel durumu ezer', () => {
    // Oyuncu başka bir soruda "gönderiliyor" durumundayken koptu
    store().startQuestion({ ...QUESTION, questionIndex: 0 });
    store().startSubmitting('C');

    store().applyRejoined(rejoinedResult(), TOKEN);

    expect(store().currentQuestion?.questionIndex).toBe(QUESTION.questionIndex);
    expect(store().answerStatus).toBe('answered');
    expect(store().selectedOption).toBe('A');
  });

  it('hostConnected başlangıç değerini player:rejoined\'dan alır', () => {
    expect(store().hostConnected).toBe(true);

    store().applyRejoined(rejoinedLobby(false), TOKEN);
    expect(store().hostConnected).toBe(false);

    store().applyRejoined(rejoinedQuestion({ hostConnected: true }), TOKEN);
    expect(store().hostConnected).toBe(true);
  });

  it('setHostConnected durumu değiştirir; oyundan çıkınca varsayılana döner', () => {
    store().applyRejoined(rejoinedLobby(), TOKEN);
    store().setHostConnected(false);
    expect(store().hostConnected).toBe(false);

    store().leaveGame();
    expect(store().hostConnected).toBe(true);
  });
});
