import type { OptionId, Quiz, QuizCreateInput } from '@/shared/contracts';

export const OPTION_IDS: readonly OptionId[] = ['A', 'B', 'C', 'D'] as const;

export const DURATION_PRESETS = [10, 15, 20, 30, 45, 60] as const;

export const POINT_PRESETS = [
  { value: 1000, label: 'Standart (1000)' },
  { value: 2000, label: 'Çift (2000)' },
  { value: 0, label: 'Puansız (0)' },
] as const;

export interface QuestionDraft {
  localKey: string;
  text: string;
  durationSec: number;
  points: number;
  options: Record<OptionId, string>;
  correctOptionId: OptionId;
}

export interface QuizDraft {
  id: string | null;
  title: string;
  description: string;
  questions: QuestionDraft[];
}

export function createEmptyQuestion(): QuestionDraft {
  return {
    localKey: `draft_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    text: '',
    durationSec: 20,
    points: 1000,
    options: { A: '', B: '', C: '', D: '' },
    correctOptionId: 'A',
  };
}

export function createEmptyQuizDraft(): QuizDraft {
  return {
    id: null,
    title: '',
    description: '',
    questions: [createEmptyQuestion()],
  };
}

export function quizToDraft(quiz: Quiz): QuizDraft {
  return {
    id: quiz.id,
    title: quiz.title,
    description: quiz.description,
    questions:
      quiz.questions.length > 0
        ? quiz.questions.map((q, index) => {
            const optionMap: Record<OptionId, string> = { A: '', B: '', C: '', D: '' };
            for (const opt of q.options) {
              if (opt.id in optionMap) {
                optionMap[opt.id] = opt.text;
              }
            }
            return {
              localKey: q.id || `loaded_${index}`,
              text: q.text,
              durationSec: q.durationSec,
              points: q.points,
              options: optionMap,
              correctOptionId: q.correctOptionId,
            };
          })
        : [createEmptyQuestion()],
  };
}

export function isQuestionValid(question: QuestionDraft): boolean {
  if (!question.text.trim()) return false;
  return OPTION_IDS.every((id) => question.options[id].trim().length > 0);
}

export function validateQuizDraft(draft: QuizDraft): string | null {
  const title = draft.title.trim();
  if (!title) return 'Quiz başlığı boş bırakılamaz.';
  if (title.length > 100) return 'Quiz başlığı en fazla 100 karakter olabilir.';
  if (draft.description.trim().length > 300) {
    return 'Açıklama en fazla 300 karakter olabilir.';
  }
  if (draft.questions.length === 0) return 'En az 1 soru eklemelisin.';
  if (draft.questions.length > 50) return 'Bir quiz en fazla 50 soru içerebilir.';

  for (let i = 0; i < draft.questions.length; i += 1) {
    const q = draft.questions[i];
    if (!q.text.trim()) {
      return `${i + 1}. sorunun metni boş bırakılamaz.`;
    }
    if (q.text.trim().length > 500) {
      return `${i + 1}. soru en fazla 500 karakter olabilir.`;
    }
    for (const id of OPTION_IDS) {
      const optText = q.options[id].trim();
      if (!optText) {
        return `${i + 1}. sorudaki ${id} şıkkı boş bırakılamaz.`;
      }
      if (optText.length > 200) {
        return `${i + 1}. sorudaki ${id} şıkkı en fazla 200 karakter olabilir.`;
      }
    }
  }

  return null;
}

export function draftToCreateInput(draft: QuizDraft): QuizCreateInput {
  return {
    title: draft.title.trim(),
    description: draft.description.trim(),
    questions: draft.questions.map((q) => ({
      text: q.text.trim(),
      durationSec: q.durationSec,
      points: q.points,
      options: OPTION_IDS.map((id) => ({
        id,
        text: q.options[id].trim(),
      })),
      correctOptionId: q.correctOptionId,
    })),
  };
}
