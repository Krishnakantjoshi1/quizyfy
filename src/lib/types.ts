import type { GenerateQuizQuestionOutput } from '@/ai/flows/generate-quiz-questions';

export type QuizQuestion = GenerateQuizQuestionOutput;

export type QuizAttempt = {
  questionData: QuizQuestion;
  userAnswer: string;
  isCorrect: boolean;
};
