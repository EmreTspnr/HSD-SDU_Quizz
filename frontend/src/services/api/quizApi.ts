import type { HealthResponse, Quiz, QuizCreateInput, QuizSummary } from '@/shared/contracts';
import { USE_MOCK, httpClient } from './httpClient';

const INITIAL_MOCK_QUIZZES: Quiz[] = [
  {
    id: 'mock_quiz_1',
    title: 'HSD SDU Web & Cloud Quiz',
    description: 'Temel web teknolojileri, API tasarımı ve bulut bilişim soruları',
    createdAt: '2026-12-04T18:00:00Z',
    questions: [
      {
        id: 'mock_q_1',
        text: 'FastAPI hangi programlama dili ile yazılır?',
        durationSec: 20,
        points: 1000,
        options: [
          { id: 'A', text: 'Python' },
          { id: 'B', text: 'Go' },
          { id: 'C', text: 'Rust' },
          { id: 'D', text: 'Java' },
        ],
        correctOptionId: 'A',
      },
      {
        id: 'mock_q_2',
        text: 'REST API tasarımında bir kaynağı güncellemek için genellikle hangi HTTP metodu kullanılır?',
        durationSec: 20,
        points: 1000,
        options: [
          { id: 'A', text: 'GET' },
          { id: 'B', text: 'PUT' },
          { id: 'C', text: 'HEAD' },
          { id: 'D', text: 'TRACE' },
        ],
        correctOptionId: 'B',
      },
    ],
  },
  {
    id: 'mock_quiz_2',
    title: 'Huawei Cloud & DevOps Temelleri',
    description: 'Konteynerler, CI/CD süreçleri ve dağıtık mimari üzerine hızlı test',
    createdAt: '2026-12-04T19:30:00Z',
    questions: [
      {
        id: 'mock_q_3',
        text: 'Konteyner imajlarını orkestre etmek için en yaygın kullanılan platform hangisidir?',
        durationSec: 20,
        points: 1000,
        options: [
          { id: 'A', text: 'Redis' },
          { id: 'B', text: 'Nginx' },
          { id: 'C', text: 'Kubernetes' },
          { id: 'D', text: 'SQLite' },
        ],
        correctOptionId: 'C',
      },
    ],
  },
];

let mockStore: Quiz[] = INITIAL_MOCK_QUIZZES.map(cloneQuiz);
let mockQuizSeq = INITIAL_MOCK_QUIZZES.length + 1;
let mockQuestionSeq = 4;

function cloneQuiz(quiz: Quiz): Quiz {
  return {
    ...quiz,
    questions: quiz.questions.map((question) => ({
      ...question,
      options: question.options.map((option) => ({ ...option })),
    })),
  };
}

function toSummary(quiz: Quiz): QuizSummary {
  return {
    id: quiz.id,
    title: quiz.title,
    description: quiz.description,
    questionCount: quiz.questions.length,
  };
}

function buildQuestions(questions: QuizCreateInput['questions']): Quiz['questions'] {
  return questions.map((question) => ({
    id: `mock_q_${mockQuestionSeq++}`,
    text: question.text,
    durationSec: question.durationSec,
    points: question.points,
    options: question.options.map((option) => ({ ...option })),
    correctOptionId: question.correctOptionId,
  }));
}

/**
 * [FE 1] FastAPI REST API istemcisi (Quiz CRUD)
 * Sözleşme: docs/contract.md -> Bölüm 3
 */
export const quizApi = {
  async health(): Promise<HealthResponse> {
    if (USE_MOCK) {
      return { status: 'ok' };
    }
    const { data } = await httpClient.get<HealthResponse>('/health');
    return data;
  },

  async verifyAdmin(adminKey: string): Promise<{ authenticated: boolean }> {
    const trimmed = adminKey.trim();
    if (!trimmed) {
      throw { response: { status: 401, data: { detail: 'Invalid or missing admin key' } } };
    }

    if (USE_MOCK) {
      const configuredMockKey = import.meta.env.VITE_MOCK_ADMIN_KEY?.trim() ?? '';
      if (!configuredMockKey) {
        throw {
          response: {
            status: 503,
            data: { detail: 'Admin key is not configured on the server' },
          },
        };
      }
      if (trimmed !== configuredMockKey) {
        throw {
          response: {
            status: 401,
            data: { detail: 'Invalid or missing admin key' },
          },
        };
      }
      return { authenticated: true };
    }

    const { data } = await httpClient.post<{ authenticated: boolean }>(
      '/admin/verify',
      undefined,
      { headers: { 'X-Admin-Key': trimmed } },
    );
    return data;
  },

  async list(): Promise<QuizSummary[]> {
    if (USE_MOCK) {
      return mockStore.map(toSummary);
    }
    const { data } = await httpClient.get<QuizSummary[]>('/quizzes');
    return data;
  },

  async getById(quizId: string): Promise<Quiz> {
    if (USE_MOCK) {
      const found = mockStore.find((quiz) => quiz.id === quizId);
      if (!found) {
        throw new Error(`Quiz bulunamadı: ${quizId}`);
      }
      return cloneQuiz(found);
    }
    const { data } = await httpClient.get<Quiz>(`/quizzes/${encodeURIComponent(quizId)}`);
    return data;
  },

  async create(payload: QuizCreateInput): Promise<Quiz> {
    if (USE_MOCK) {
      const created: Quiz = {
        id: `mock_quiz_${mockQuizSeq++}`,
        title: payload.title,
        description: payload.description,
        createdAt: new Date().toISOString(),
        questions: buildQuestions(payload.questions),
      };
      mockStore = [created, ...mockStore];
      return cloneQuiz(created);
    }
    const { data } = await httpClient.post<Quiz>('/quizzes', payload);
    return data;
  },

  async update(quizId: string, payload: QuizCreateInput): Promise<Quiz> {
    if (USE_MOCK) {
      const index = mockStore.findIndex((quiz) => quiz.id === quizId);
      if (index === -1) {
        throw new Error(`Quiz bulunamadı: ${quizId}`);
      }
      const existing = mockStore[index];
      const updated: Quiz = {
        ...existing,
        title: payload.title,
        description: payload.description,
        questions: buildQuestions(payload.questions),
      };
      mockStore[index] = updated;
      return cloneQuiz(updated);
    }
    const { data } = await httpClient.put<Quiz>(`/quizzes/${encodeURIComponent(quizId)}`, payload);
    return data;
  },

  async remove(quizId: string): Promise<void> {
    if (USE_MOCK) {
      const index = mockStore.findIndex((quiz) => quiz.id === quizId);
      if (index === -1) {
        throw new Error(`Quiz bulunamadı: ${quizId}`);
      }
      mockStore = mockStore.filter((quiz) => quiz.id !== quizId);
      return;
    }
    await httpClient.delete(`/quizzes/${encodeURIComponent(quizId)}`);
  },
};
