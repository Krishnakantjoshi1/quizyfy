'use server';

import { generateQuizQuestion, GenerateQuizQuestionInput } from '@/ai/flows/generate-quiz-questions';
import { QuizQuestion, Quiz, QuizAttempt } from '@/lib/types';
import { getFirestore, doc, addDoc, collection, writeBatch, serverTimestamp } from 'firebase/firestore';
import { initializeFirebase } from '@/firebase';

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

export async function saveQuizAttemptAction({ quizData, attempts }: { quizData: Omit<Quiz, 'endTime' | 'id'>, attempts: QuizAttempt[] }): Promise<string> {
    const { firestore } = initializeFirebase();
    
    try {
        // We need to set an ID for the quiz doc locally first, because question docs need to reference it.
        const quizCollectionRef = collection(firestore, 'users', quizData.userId, 'quizzes');
        const newQuizDocRef = doc(quizCollectionRef); // Create a reference with a new ID
        
        const batch = writeBatch(firestore);

        // 1. Set the quiz document data.
        batch.set(newQuizDocRef, {
            ...quizData,
            id: newQuizDocRef.id, // Store the generated ID in the document itself.
            startTime: serverTimestamp(),
            endTime: serverTimestamp() // Use server timestamp for accuracy
        });
        
        // 2. Set the quiz question documents in the subcollection.
        attempts.forEach(attempt => {
            const questionDocRef = doc(collection(newQuizDocRef, 'quizQuestions')); // Doc in subcollection
            batch.set(questionDocRef, {
                ...attempt,
                quizId: newQuizDocRef.id,
                // questionId is not a field in the model, removing it.
            });
        });

        await batch.commit();

        return newQuizDocRef.id;

    } catch (error) {
        console.error('Error saving quiz attempt:', error);
        throw new Error('Could not save quiz attempt.');
    }
}
