'use server';

import { generateQuizQuestion, GenerateQuizQuestionInput } from '@/ai/flows/generate-quiz-questions';
import { QuizQuestion, Quiz, QuizAttempt } from '@/lib/types';
import { getFirestore, addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { firebaseConfig } from '@/firebase/config';

// Helper function to initialize Firebase on the server
function getAdminFirestore() {
    if (!getApps().length) {
        initializeApp(firebaseConfig);
    }
    return getFirestore();
}

export async function getNewQuestionAction(input: GenerateQuizQuestionInput): Promise<QuizQuestion> {
  try {
    const question = await generateQuizQuestion(input);
    // Ensure the correct answer is always one of the options.
    if (!question.options.includes(question.answer)) {
        // If not, replace a random option with the correct answer.
        const randomIndex = Math.floor(Math.random() * (question.options.length + 1));
        question.options.splice(randomIndex, 0, question.answer);
        // And remove one to keep the count consistent if needed, e.g. if you want always 4 options
        if(question.options.length > 4) {
            question.options.pop();
        }
    }
    return question;
  } catch (error) {
    console.error('Error generating quiz question:', error);
    throw new Error('Could not generate a new question. Please try again later.');
  }
}

export async function saveQuizAttemptAction({ quizData, attempts }: { quizData: Omit<Quiz, 'id' | 'startTime' | 'endTime' | 'attempts'>, attempts: QuizAttempt[] }): Promise<string> {
    const firestore = getAdminFirestore();
    
    try {
        const quizCollectionRef = collection(firestore, 'users', quizData.userId, 'quizzes');
        
        const newQuizDoc = await addDoc(quizCollectionRef, {
            ...quizData,
            attempts: attempts, // Store attempts array directly
            startTime: serverTimestamp(),
            endTime: serverTimestamp()
        });

        return newQuizDoc.id;

    } catch (error) {
        console.error('Error saving quiz attempt:', error);
        throw new Error('Could not save quiz attempt.');
    }
}
