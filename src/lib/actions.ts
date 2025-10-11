'use server';

import { generateQuizQuestion, GenerateQuizQuestionInput } from '@/ai/flows/generate-quiz-questions';
import { QuizQuestion, Quiz, QuizAttempt } from '@/lib/types';
import { getFirestore, doc, addDoc, collection, writeBatch } from 'firebase/firestore';
import { initializeFirebase } from '@/firebase';

export async function getNewQuestionAction(input: GenerateQuizQuestionInput): Promise<QuizQuestion> {
  try {
    const question = await generateQuizQuestion(input);
    if (!question.options.includes(question.answer)) {
      const randomIndex = Math.floor(Math.random() * question.options.length);
      question.options[randomIndex] = question.answer;
    }
    return question;
  } catch (error) {
    console.error('Error generating quiz question:', error);
    throw new Error('Could not generate a new question. Please try again later.');
  }
}

export async function saveQuizAttemptAction({ quizData, attempts }: { quizData: Quiz, attempts: QuizAttempt[] }): Promise<string> {
    const { firestore } = initializeFirebase();
    
    try {
        const quizzesCollectionRef = collection(firestore, 'users', quizData.userId, 'quizzes');
        const quizDocRef = await addDoc(quizzesCollectionRef, {
            ...quizData,
            id: '', // Firestore will generate an ID
        });
        
        const batch = writeBatch(firestore);

        attempts.forEach(attempt => {
            const questionDocRef = doc(collection(quizDocRef, 'quizQuestions'));
            batch.set(questionDocRef, {
                ...attempt,
                quizId: quizDocRef.id,
                questionId: questionDocRef.id // Not ideal, but we don't have a separate questions collection
            });
        });

        await batch.commit();

        return quizDocRef.id;

    } catch (error) {
        console.error('Error saving quiz attempt:', error);
        throw new Error('Could not save quiz attempt.');
    }
}
