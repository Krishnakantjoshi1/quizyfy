'use client';

import { getFirestore, addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { Quiz, QuizAttempt } from '@/lib/types';
import { addDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Firestore } from 'firebase/firestore';

export async function saveQuizAttempt(
    firestore: Firestore,
    quizData: Omit<Quiz, 'id' | 'startTime' | 'endTime' | 'attempts'>,
    attempts: QuizAttempt[]
): Promise<string> {
    try {
        const quizCollectionRef = collection(firestore, 'users', quizData.userId, 'quizzes');
        
        const newQuizDoc = await addDoc(quizCollectionRef, {
            ...quizData,
            attempts: attempts,
            startTime: serverTimestamp(),
            endTime: serverTimestamp()
        });

        return newQuizDoc.id;

    } catch (error) {
        console.error('Error saving quiz attempt:', error);
        throw new Error('Could not save quiz attempt.');
    }
}
