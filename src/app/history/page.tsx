'use client';
import { useUser, useFirestore, useMemoFirebase } from '@/firebase';
import { useCollection } from '@/firebase/firestore/use-collection';
import { Quiz } from '@/lib/types';
import { collection, query, orderBy } from 'firebase/firestore';
import { SiteHeader } from '@/components/site-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { format } from 'date-fns';
import { ArrowRight, History, BookOpenCheck } from 'lucide-react';

const QuizCardSkeleton = () => (
    <Card>
        <CardHeader className="flex flex-row items-center justify-between">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-8 w-24" />
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4">
            <div className='space-y-2'>
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-6 w-12" />
            </div>
            <div className='space-y-2'>
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-6 w-12" />
            </div>
        </CardContent>
    </Card>
)

export default function HistoryPage() {
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();

    const quizzesQuery = useMemoFirebase(() => {
        if (!user) return null;
        return query(collection(firestore, 'users', user.uid, 'quizzes'), orderBy('endTime', 'desc'));
    }, [firestore, user]);

    const { data: quizzes, isLoading: isQuizzesLoading } = useCollection<Quiz>(quizzesQuery);

    const isLoading = isUserLoading || isQuizzesLoading;

    return (
        <div className="flex flex-col min-h-screen bg-muted/20">
            <SiteHeader />
            <main className="flex-1 container mx-auto px-4 py-8 md:py-12">
                <div className="max-w-4xl mx-auto">
                    <div className="flex items-center gap-4 mb-8">
                        <History className="h-8 w-8 text-primary" />
                        <h1 className="text-3xl font-headline font-bold">Quiz History</h1>
                    </div>

                    <div className='space-y-4'>
                        {isLoading && (
                            <>
                                <QuizCardSkeleton />
                                <QuizCardSkeleton />
                                <QuizCardSkeleton />
                            </>
                        )}

                        {!isLoading && (!quizzes || quizzes.length === 0) && (
                            <Card className="text-center py-12">
                                <CardHeader>
                                    <BookOpenCheck className="mx-auto h-16 w-16 text-muted-foreground" />
                                    <CardTitle className="mt-4">No History Found</CardTitle>
                                    <CardDescription>You haven't completed any quizzes yet. Take one to see your history!</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <Button asChild>
                                        <Link href="/quiz">Start a New Quiz</Link>
                                    </Button>
                                </CardContent>
                            </Card>
                        )}

                        {!isLoading && quizzes && quizzes.map(quiz => (
                             <Card key={quiz.id} className="hover:border-primary/50 transition-colors">
                                <CardHeader className="flex flex-row items-center justify-between">
                                    <div>
                                        <CardTitle className="font-semibold text-lg">{quiz.attempts[0]?.questionData.topic || 'General Knowledge'}</CardTitle>
                                        <CardDescription>{format(quiz.endTime.toDate(), 'PPP p')}</CardDescription>
                                    </div>
                                    <Button asChild variant="secondary">
                                         <Link href={`/history/${quiz.id}`}>
                                            View Report <ArrowRight className="ml-2 h-4 w-4" />
                                        </Link>
                                    </Button>
                                </CardHeader>
                                <CardContent className="grid grid-cols-2 gap-4 border-t pt-4">
                                     <div className="p-4 bg-muted/50 rounded-lg">
                                        <p className="text-sm text-muted-foreground">Final Score</p>
                                        <p className="text-2xl font-bold">{quiz.score} / {quiz.totalQuestions}</p>
                                    </div>
                                    <div className="p-4 bg-muted/50 rounded-lg">
                                        <p className="text-sm text-muted-foreground">Accuracy</p>
                                        <p className="text-2xl font-bold">{((quiz.score / quiz.totalQuestions) * 100).toFixed(0)}%</p>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </div>
            </main>
        </div>
    );
}
