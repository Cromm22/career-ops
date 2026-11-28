export function pickQuestions(
  skills: string[] | undefined,
  count?: number,
): Array<{ id: string; prompt: string; choices: string[]; skills: string[]; answer: number }>;
export function publicQuestion(q: {
  id: string;
  prompt: string;
  choices: string[];
  skills: string[];
}): { id: string; prompt: string; choices: string[]; skills: string[] };
export function gradeAnswers(
  answers: Record<string, number>,
  questionIds: string[],
): { scorePct: number; passed: boolean; total: number; correct: number; results: unknown[] };
