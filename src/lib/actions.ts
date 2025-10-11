'use server';

import { generateQuizQuestion, GenerateQuizQuestionInput } from '@/ai/flows/generate-quiz-questions';
import { QuizQuestion } from '@/lib/types';

export async function getNewQuestionAction(input: GenerateQuizQuestionInput): Promise<QuizQuestion> {
  try {
    const question = await generateQuizQuestion(input);
    // The AI can sometimes return options that don't include the answer. We'll fix that.
    if (!question.options.includes(question.answer)) {
      // Replace a random option with the correct answer
      const randomIndex = Math.floor(Math.random() * question.options.length);
      question.options[randomIndex] = question.answer;
    }
    return question;
  } catch (error) {
    console.error('Error generating quiz question:', error);
    throw new Error('Could not generate a new question. Please try again later.');
  }
}
