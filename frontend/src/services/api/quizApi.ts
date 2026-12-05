import type { Quiz, QuizCreateInput, QuizSummary } from '@/shared/contracts';
import { httpClient } from './httpClient';

/**
 * [FE 1] FastAPI REST API istemcisi (Quiz CRUD)
 * Sözleşme: docs/contract.md -> Bölüm 3
 */
export const quizApi = {
  async list(): Promise<QuizSummary[]> {
    const { data } = await httpClient.get<QuizSummary[]>('/quizzes');
    return data;
  },

  async getById(quizId: string): Promise<Quiz> {
    const { data } = await httpClient.get<Quiz>(`/quizzes/${quizId}`);
    return data;
  },

  async create(payload: QuizCreateInput): Promise<Quiz> {
    const { data } = await httpClient.post<Quiz>('/quizzes', payload);
    return data;
  },

  async update(quizId: string, payload: QuizCreateInput): Promise<Quiz> {
    const { data } = await httpClient.put<Quiz>(`/quizzes/${quizId}`, payload);
    return data;
  },

  async remove(quizId: string): Promise<void> {
    await httpClient.delete(`/quizzes/${quizId}`);
  },
};
