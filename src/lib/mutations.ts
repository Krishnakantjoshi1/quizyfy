'use client';

import { addDoc, collection, serverTimestamp, Firestore } from 'firebase/firestore';
import { Quiz } from '@/lib/types';


export async function saveQuizAttempt(
    firestore: Firestore,
    userId: string,
    quizData: Omit<Quiz, 'id' | 'startTime' | 'endTime'>
): Promise<string> {
    try {
        const quizCollectionRef = collection(firestore, 'users', userId, 'quizzes');
        
        const newQuizDoc = await addDoc(quizCollectionRef, {
            ...quizData,
            startTime: serverTimestamp(),
            endTime: serverTimestamp()
        });

        return newQuizDoc.id;

    } catch (error) {
        console.error('Error saving quiz attempt:', error);
        throw new Error('Could not save quiz attempt.');
    }
}
