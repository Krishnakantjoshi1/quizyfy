'use server';

/**
 * @fileOverview Generates an explanation for a quiz question.
 *
 * - generateExplanation - A function that generates an explanation for a given question and answer.
 * - GenerateExplanationInput - The input type for the generateExplanation function.
 * - GenerateExplanationOutput - The return type for the generateExplanation function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateExplanationInputSchema = z.object({
  question: z.string().describe('The quiz question.'),
  answer: z.string().describe('The correct answer to the question.'),
  userAnswer: z.string().describe('The answer provided by the user.'),
  options: z.array(z.string()).describe('All possible answer options.'),
});
export type GenerateExplanationInput = z.infer<typeof GenerateExplanationInputSchema>;


const GenerateExplanationOutputSchema = z.object({
  explanation: z
    .string()
    .describe('A clear and concise explanation of the correct answer.'),
});
export type GenerateExplanationOutput = z.infer<typeof GenerateExplanationOutputSchema>;


export async function generateExplanation(
    input: GenerateExplanationInput
  ): Promise<GenerateExplanationOutput> {
    return generateExplanationFlow(input);
  }

  const prompt = ai.definePrompt({
    name: 'generateExplanationPrompt',
    input: {schema: GenerateExplanationInputSchema},
    output: {schema: GenerateExplanationOutputSchema},
    prompt: `You are an expert educator. Your goal is to explain the answer to a quiz question clearly and concisely.

    Question: {{{question}}}
    Options: {{#each options}}- {{{this}}}{{/each}}

    The correct answer is: {{{answer}}}
    The user's answer was: {{{userAnswer}}}

    Based on this, provide an explanation.
    - If the user was correct, affirm their answer and explain why it is correct.
    - If the user was incorrect, gently correct them, explain why their answer is wrong, and why the correct answer is right.
    - Keep the explanation focused and easy to understand for a learner.
    `,
  });

  const generateExplanationFlow = ai.defineFlow(
    {
      name: 'generateExplanationFlow',
      inputSchema: GenerateExplanationInputSchema,
      outputSchema: GenerateExplanationOutputSchema,
    },
    async input => {
      const {output} = await prompt(input);
      return output!;
    }
  );
