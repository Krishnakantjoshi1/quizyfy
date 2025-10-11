'use server';

/**
 * @fileOverview Adjusts the difficulty of subsequent quiz questions based on the user's answers.
 *
 * - adjustQuestionDifficulty - A function that adjusts the difficulty of the question based on user performance.
 * - AdjustQuestionDifficultyInput - The input type for the adjustQuestionDifficulty function.
 * - AdjustQuestionDifficultyOutput - The return type for the adjustQuestionDifficulty function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AdjustQuestionDifficultyInputSchema = z.object({
  userAnswerCorrect: z
    .boolean()
    .describe('Whether the user answered the current question correctly.'),
  currentDifficulty: z
    .number()
    .describe('The current difficulty level of the quiz (e.g., 1-10).'),
  questionConcept: z
    .string()
    .describe('The primary concept covered by the current question.'),
  newQuestionConcept: z
    .string()
    .describe('The primary concept covered by the new question.'),
});
export type AdjustQuestionDifficultyInput = z.infer<
  typeof AdjustQuestionDifficultyInputSchema
>;

const AdjustQuestionDifficultyOutputSchema = z.object({
  adjustedDifficulty: z
    .number()
    .describe('The adjusted difficulty level for the next question.'),
  reasoning: z
    .string()
    .describe('The reasoning behind the difficulty adjustment.'),
});
export type AdjustQuestionDifficultyOutput = z.infer<
  typeof AdjustQuestionDifficultyOutputSchema
>;

export async function adjustQuestionDifficulty(
  input: AdjustQuestionDifficultyInput
): Promise<AdjustQuestionDifficultyOutput> {
  return adjustQuestionDifficultyFlow(input);
}

const prompt = ai.definePrompt({
  name: 'adjustQuestionDifficultyPrompt',
  input: {schema: AdjustQuestionDifficultyInputSchema},
  output: {schema: AdjustQuestionDifficultyOutputSchema},
  prompt: `You are an AI assistant designed to adjust the difficulty of quiz questions.

  Based on the user's performance and the relationship between question concepts, you will determine the appropriate difficulty level for the next question.

  Here's the information:
  - User answered correctly: {{{userAnswerCorrect}}}
  - Current difficulty: {{{currentDifficulty}}}
  - Current question concept: {{{questionConcept}}}
  - New question concept: {{{newQuestionConcept}}}

  Consider these factors:
  - If the user answered correctly, increase the difficulty, especially if the new question concept is related to the current one.
  - If the user answered incorrectly, decrease the difficulty.
  - The difficulty should remain within a reasonable range (e.g., 1-10).
  - Explain the reasoning behind the difficulty adjustment.

  Output the adjustedDifficulty and the reasoning in a JSON format.
  `,
});

const adjustQuestionDifficultyFlow = ai.defineFlow(
  {
    name: 'adjustQuestionDifficultyFlow',
    inputSchema: AdjustQuestionDifficultyInputSchema,
    outputSchema: AdjustQuestionDifficultyOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
