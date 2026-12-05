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

export interface QuizDraftLoadResult {
  draft: QuizDraft;
  hasUnsupportedOptions: boolean;
  unsupportedOptionWarning?: string;
}

export function quizToDraftWithMeta(quiz: Quiz): QuizDraftLoadResult {
  const unsupportedReasons: string[] = [];

  const questions: QuestionDraft[] =
    quiz.questions.length > 0
      ? quiz.questions.map((q, index) => {
          const questionNo = index + 1;
          const optionMap: Record<OptionId, string> = { A: '', B: '', C: '', D: '' };
          const seenStandardIds = new Set<OptionId>();
          const nonStandardIds: string[] = [];

          for (const opt of q.options) {
            if ((OPTION_IDS as readonly string[]).includes(opt.id)) {
              const stdId = opt.id as OptionId;
              if (seenStandardIds.has(stdId)) {
                nonStandardIds.push(opt.id);
              } else {
                seenStandardIds.add(stdId);
                optionMap[stdId] = opt.text;
              }
            } else {
              nonStandardIds.push(opt.id);
            }
          }

          if (q.options.length !== OPTION_IDS.length) {
            unsupportedReasons.push(
              `${questionNo}. soruda ${q.options.length} şık var (editör yalnızca 4 şıklı A-D yapısını destekler)`,
            );
          }

          if (nonStandardIds.length > 0) {
            unsupportedReasons.push(
              `${questionNo}. soruda A-D dışında veya tekrarlanan şık kimliği bulunuyor (${nonStandardIds.join(', ')})`,
            );
          }

          const hasValidCorrectId = (OPTION_IDS as readonly string[]).includes(
            q.correctOptionId,
          );
          if (!hasValidCorrectId) {
            unsupportedReasons.push(
              `${questionNo}. sorunun doğru şıkkı (${q.correctOptionId}) A-D aralığının dışında`,
            );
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
      : [createEmptyQuestion()];

  const hasUnsupportedOptions = unsupportedReasons.length > 0;
  const unsupportedOptionWarning = hasUnsupportedOptions
    ? `Bu quiz editörün desteklemediği şık yapısı içeriyor (${unsupportedReasons.join('; ')}). Veri kaybını önlemek için bu quiz üzerinden Kaydet / Güncelleme engellendi; ancak listeden doğrudan Host olarak başlatabilirsin.`
    : undefined;

  return {
    draft: {
      id: quiz.id,
      title: quiz.title,
      description: quiz.description,
      questions,
    },
    hasUnsupportedOptions,
    unsupportedOptionWarning,
  };
}

export function quizToDraft(quiz: Quiz): QuizDraft {
  return quizToDraftWithMeta(quiz).draft;
}

export function isQuestionValid(question: QuestionDraft): boolean {
  const text = question.text.trim();
  if (!text || text.length > 500) return false;
  if (
    !Number.isFinite(question.durationSec) ||
    question.durationSec < 5 ||
    question.durationSec > 120
  ) {
    return false;
  }
  if (!Number.isFinite(question.points) || question.points < 0 || question.points > 10000) {
    return false;
  }
  if (!OPTION_IDS.includes(question.correctOptionId)) return false;

  return OPTION_IDS.every((id) => {
    const optText = question.options[id].trim();
    return optText.length >= 1 && optText.length <= 200;
  });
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
    const qText = q.text.trim();
    if (!qText) {
      return `${i + 1}. sorunun metni boş bırakılamaz.`;
    }
    if (qText.length > 500) {
      return `${i + 1}. soru en fazla 500 karakter olabilir.`;
    }
    if (!Number.isFinite(q.durationSec) || q.durationSec < 5 || q.durationSec > 120) {
      return `${i + 1}. sorunun süresi 5 ile 120 saniye arasında olmalıdır.`;
    }
    if (!Number.isFinite(q.points) || q.points < 0 || q.points > 10000) {
      return `${i + 1}. sorunun puanı 0 ile 10000 arasında olmalıdır.`;
    }
    if (!OPTION_IDS.includes(q.correctOptionId)) {
      return `${i + 1}. soru için geçerli bir doğru cevap (A-D) seçilmelidir.`;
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
