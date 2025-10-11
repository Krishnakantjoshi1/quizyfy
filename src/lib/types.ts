import type { GenerateQuizQuestionOutput } from '@/ai/flows/generate-quiz-questions';
import { Timestamp } from 'firebase/firestore';

export type QuizQuestion = GenerateQuizQuestionOutput;

export type QuizAttempt = {
  questionData: QuizQuestion;
  userAnswer: string;
  isCorrect: boolean;
};

export interface Quiz {
    id: string;
    userId: string;
    startTime: Timestamp;
    endTime: Timestamp;
    score: number;
    totalQuestions: number;
    attempts: QuizAttempt[];
}

export interface QuizResults {
    attempts: QuizAttempt[];
    score: number;
    quizId: string;
}
