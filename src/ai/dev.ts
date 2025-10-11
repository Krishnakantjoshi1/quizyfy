import { config } from 'dotenv';
config();

import '@/ai/flows/generate-quiz-questions.ts';
import '@/ai/flows/adjust-question-difficulty.ts';
import '@/ai/flows/generate-explanation.ts';
