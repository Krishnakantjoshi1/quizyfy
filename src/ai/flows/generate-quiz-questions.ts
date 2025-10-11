'use server';

/**
 * @fileOverview A quiz question generation AI agent.
 *
 * - generateQuizQuestion - A function that generates a quiz question based on user performance.
 * - GenerateQuizQuestionInput - The input type for the generateQuizQuestion function.
 * - GenerateQuizQuestionOutput - The return type for the generateQuizQuestion function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateQuizQuestionInputSchema = z.object({
  userPerformance: z
    .string()
    .describe(
      'A description of the users performance on prior questions, including topics and difficulty.'
    ),
  topic: z.string().optional().describe('The topic for the quiz question.'),
  askedQuestions: z.array(z.string()).optional().describe('A list of questions that have already been asked in this quiz session.'),
});
export type GenerateQuizQuestionInput = z.infer<
  typeof GenerateQuizQuestionInputSchema
>;

const GenerateQuizQuestionOutputSchema = z.object({
  question: z.string().describe('The generated quiz question.'),
  answer: z.string().describe('The correct answer to the question.'),
  options: z.array(z.string()).describe('The possible answers to the question.'),
  topic: z.string().describe('The topic of the question.'),
  difficulty: z.string().describe('The difficulty level of the question.'),
});

export type GenerateQuizQuestionOutput = z.infer<
  typeof GenerateQuizQuestionOutputSchema
>;

export async function generateQuizQuestion(
  input: GenerateQuizQuestionInput
): Promise<GenerateQuizQuestionOutput> {
  return generateQuizQuestionFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateQuizQuestionPrompt',
  input: {schema: GenerateQuizQuestionInputSchema},
  output: {schema: GenerateQuizQuestionOutputSchema},
  prompt: `You are an expert quiz question generator. Generate a quiz question, with answer options, a correct answer, topic and difficulty based on the user's performance.

{{#if topic}}
The quiz topic is: {{{topic}}}
{{/if}}

User Performance: {{{userPerformance}}}

{{#if askedQuestions.length}}
Do not generate any of the following questions that have already been asked:
{{#each askedQuestions}}
- {{{this}}}
{{/each}}
{{/if}}

Output the quiz question, answer, options, topic, and difficulty. Ensure that the answer is always present in the options array.
`,
});

const generateQuizQuestionFlow = ai.defineFlow(
  {
    name: 'generateQuizQuestionFlow',
    inputSchema: GenerateQuizQuestionInputSchema,
    outputSchema: GenerateQuizQuestionOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
