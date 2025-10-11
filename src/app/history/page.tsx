'use client';
import { useUser, useFirestore, useMemoFirebase } from '@/firebase';
import { useCollection } from '@/firebase/firestore/use-collection';
import { Quiz } from '@/lib/types';
import { collection } from 'firebase/firestore';
import { SiteHeader } from '@/components/site-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { format } from 'date-fns';
import { ArrowRight, History } from 'lucide-react';

export default function HistoryPage() {
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();

    const quizzesQuery = useMemoFirebase(() => {
        if (!user) return null;
        return collection(firestore, 'users', user.uid, 'quizzes');
    }, [firestore, user]);

    const { data: quizzes, isLoading: isQuizzesLoading } = useCollection<Quiz>(quizzesQuery);

    const isLoading = isUserLoading || isQuizzesLoading;

    const sortedQuizzes = quizzes?.sort((a, b) => b.endTime.toMillis() - a.endTime.toMillis());

    return (
        <div className="flex flex-col min-h-screen">
            <SiteHeader />
            <main className="flex-1 container mx-auto px-4 py-8 md:py-12">
                <div className="max-w-4xl mx-auto">
                    <div className="flex items-center gap-4 mb-8">
                        <History className="h-8 w-8" />
                        <h1 className="text-3xl font-headline font-bold">Quiz History</h1>
                    </div>

                    {isLoading && (
                        <Card>
                            <CardHeader>
                                <Skeleton className="h-8 w-1/2" />
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-4">
                                    <Skeleton className="h-12 w-full" />
                                    <Skeleton className="h-12 w-full" />
                                    <Skeleton className="h-12 w-full" />
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {!isLoading && (!sortedQuizzes || sortedQuizzes.length === 0) && (
                        <Card className="text-center">
                            <CardHeader>
                                <CardTitle>No History Found</CardTitle>
                                <CardDescription>You haven't completed any quizzes yet. Take one to see your history!</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <Button asChild>
                                    <Link href="/quiz">Start a New Quiz</Link>
                                </Button>
                            </CardContent>
                        </Card>
                    )}

                    {!isLoading && sortedQuizzes && sortedQuizzes.length > 0 && (
                         <Card>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Date</TableHead>
                                        <TableHead>Score</TableHead>
                                        <TableHead>Accuracy</TableHead>
                                        <TableHead></TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {sortedQuizzes.map(quiz => (
                                        <TableRow key={quiz.id}>
                                            <TableCell>{format(quiz.endTime.toDate(), 'PPP p')}</TableCell>
                                            <TableCell>{quiz.score}/{quiz.totalQuestions}</TableCell>
                                            <TableCell>{((quiz.score / quiz.totalQuestions) * 100).toFixed(0)}%</TableCell>
                                            <TableCell className="text-right">
                                                <Button asChild variant="ghost" size="icon">
                                                    <Link href={`/history/${quiz.id}`}>
                                                        <ArrowRight className="h-4 w-4" />
                                                    </Link>
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                         </Card>
                    )}
                </div>
            </main>
        </div>
    );
}
