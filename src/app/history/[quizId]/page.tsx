'use client';

import { useParams } from 'next/navigation';
import { useUser, useFirestore, useMemoFirebase } from '@/firebase';
import { useDoc } from '@/firebase/firestore/use-doc';
import { Quiz } from '@/lib/types';
import { doc } from 'firebase/firestore';
import { SiteHeader } from '@/components/site-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { CheckCircle2, XCircle, Award } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

export default function QuizDetailsPage() {
    const { quizId } = useParams();
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();

    const quizDocRef = useMemoFirebase(() => {
        if (!user || !quizId) return null;
        return doc(firestore, 'users', user.uid, 'quizzes', quizId as string);
    }, [firestore, user, quizId]);

    const { data: quiz, isLoading: isQuizLoading } = useDoc<Quiz>(quizDocRef);

    const isLoading = isUserLoading || isQuizLoading;

    if (isLoading) {
        return (
            <div className="flex flex-col min-h-screen bg-muted/20">
                <SiteHeader />
                <main className="flex-1 container mx-auto px-4 py-8 md:py-12">
                     <div className='max-w-3xl mx-auto'>
                        <Card className="mb-8">
                        <CardHeader>
                            <Skeleton className="h-10 w-48 mx-auto" />
                            <Skeleton className="h-6 w-64 mx-auto mt-4" />
                        </CardHeader>
                        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Skeleton className="h-24 w-full" />
                            <Skeleton className="h-24 w-full" />
                        </CardContent>
                        </Card>
                        <div className="space-y-4">
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-16 w-full" />
                        <Skeleton className="h-16 w-full" />
                        </div>
                    </div>
                </main>
            </div>
        );
    }
    
    if (!quiz) {
        return (
            <div className="flex flex-col min-h-screen bg-muted/20">
                <SiteHeader />
                <main className="flex-1 container mx-auto px-4 py-8 md:py-12">
                    <Card className="max-w-3xl mx-auto text-center py-12">
                        <CardHeader>
                            <CardTitle>Quiz Not Found</CardTitle>
                            <CardDescription>The quiz you are looking for does not exist or you do not have permission to view it.</CardDescription>
                        </CardHeader>
                    </Card>
                </main>
            </div>
        )
    }

    const accuracy = quiz.totalQuestions > 0 ? (quiz.score / quiz.totalQuestions) * 100 : 0;
    const attempts = quiz.attempts || [];

    return (
        <div className="flex flex-col min-h-screen bg-muted/20">
            <SiteHeader />
            <main className="flex-1 container mx-auto px-4 py-8 md:py-12">
                <div className="max-w-3xl mx-auto">
                    <Card className="mb-8 text-center">
                        <CardHeader>
                            <Award className="mx-auto h-16 w-16 text-primary" />
                            <CardTitle className="font-headline text-4xl">Quiz Results</CardTitle>
                            <CardDescription className="text-lg">
                                {quiz.endTime ? `Taken on ${format(quiz.endTime.toDate(), 'PPP p')}` : ''}
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4 text-center">
                            <div className="p-4 bg-muted/50 rounded-lg">
                                <p className="text-sm text-muted-foreground">Final Score</p>
                                <p className="text-4xl font-bold">{quiz.score} / {quiz.totalQuestions}</p>
                            </div>
                            <div className="p-4 bg-muted/50 rounded-lg">
                                <p className="text-sm text-muted-foreground">Accuracy</p>
                                <p className="text-4xl font-bold">{accuracy.toFixed(0)}%</p>
                            </div>
                        </CardContent>
                    </Card>

                    <div className="space-y-4">
                        <h2 className="text-2xl font-headline font-semibold">Review Your Answers</h2>
                        <Card>
                            <Accordion type="single" collapsible className="w-full">
                                {attempts.map((attempt, index) => (
                                    <AccordionItem value={`item-${index}`} key={index} className={cn(index === attempts.length - 1 && "border-b-0")}>
                                        <AccordionTrigger className="hover:no-underline px-6">
                                            <div className="flex items-center gap-4 text-left w-full">
                                                {attempt.isCorrect ? (
                                                    <CheckCircle2 className="h-6 w-6 text-green-500 flex-shrink-0" />
                                                ) : (
                                                    <XCircle className="h-6 w-6 text-destructive flex-shrink-0" />
                                                )}
                                                <span className="flex-1 font-medium">{attempt.questionData.question}</span>
                                                <Badge variant="outline" className="ml-4 whitespace-nowrap">{attempt.questionData.difficulty}</Badge>
                                            </div>
                                        </AccordionTrigger>
                                        <AccordionContent className="space-y-3 px-6 pb-4">
                                            <div className="pl-10">
                                                <p className={cn("p-3 rounded-md text-sm", attempt.isCorrect ? "bg-green-500/10" : "bg-destructive/10")}>
                                                    Your answer: <span className="font-medium">{attempt.userAnswer}</span>
                                                </p>
                                                {!attempt.isCorrect && (
                                                    <p className="p-3 mt-2 rounded-md bg-green-500/10 text-sm">
                                                        Correct answer: <span className="font-medium">{attempt.questionData.answer}</span>
                                                    </p>
                                                )}
                                            </div>
                                        </AccordionContent>
                                    </AccordionItem>
                                ))}
                            </Accordion>
                        </Card>
                    </div>
                </div>
            </main>
        </div>
    );
}
