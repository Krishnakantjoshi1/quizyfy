'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { SiteHeader } from '@/components/site-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Skeleton } from '@/components/ui/skeleton';
import type { QuizAttempt, QuizResults } from '@/lib/types';
import { CheckCircle2, XCircle, Award, Target, Repeat, History } from 'lucide-react';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';

export default function ResultsPage() {
  const router = useRouter();
  const [results, setResults] = useState<QuizAttempt[] | null>(null);
  const [quizId, setQuizId] = useState<string | null>(null);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
    const resultsData = localStorage.getItem('quizResults');
    if (resultsData) {
      const parsedResults: QuizResults = JSON.parse(resultsData);
      setResults(parsedResults.attempts);
      setQuizId(parsedResults.quizId);
      // It's good practice to clean up local storage after use
      // localStorage.removeItem('quizResults');
    } else {
      // If there are no results, redirect to the home page to avoid showing an empty state
      router.replace('/');
    }
  }, [router]);

  if (!isClient || !results) {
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

  const finalScore = results.filter(attempt => attempt.isCorrect).length;
  const accuracy = results.length > 0 ? (finalScore / results.length) * 100 : 0;
  let feedback = { title: "Great Effort!", message: "Every attempt is a step forward. Keep learning!", color: "text-orange-500" };

  if (accuracy >= 80) {
    feedback = { title: "Excellent Work!", message: "You have a strong grasp of these topics. Well done!", color: "text-green-500" };
  } else if (accuracy >= 50) {
    feedback = { title: "Good Job!", message: "You're building a solid foundation. Keep practicing!", color: "text-blue-500" };
  }

  const quizTopic = results[0]?.questionData?.topic || '';

  return (
    <div className="flex flex-col min-h-screen bg-muted/20">
      <SiteHeader />
      <main className="flex-1 container mx-auto px-4 py-8 md:py-12">
        <div className="max-w-3xl mx-auto">
          <Card className="mb-8 text-center animate-in fade-in-50 duration-500">
            <CardHeader>
              <Award className={cn("mx-auto h-16 w-16", feedback.color)} />
              <CardTitle className="font-headline text-4xl">{feedback.title}</CardTitle>

              <CardDescription className="text-lg">{feedback.message}</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4 text-center">
                <div className="p-4 bg-muted/50 rounded-lg">
                    <p className="text-sm text-muted-foreground">Final Score</p>
                    <p className="text-4xl font-bold">{finalScore} / {results.length}</p>
                </div>
                <div className="p-4 bg-muted/50 rounded-lg">
                    <p className="text-sm text-muted-foreground">Accuracy</p>
                    <p className="text-4xl font-bold">{accuracy.toFixed(0)}%</p>
                </div>
            </CardContent>
          </Card>

          <div className="space-y-4">
             <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                <h2 className="text-2xl font-headline font-semibold">Review Your Answers</h2>
                <div className="flex gap-2">
                    <Button asChild>
                        <Link href={`/quiz?topic=${encodeURIComponent(quizTopic)}`}>
                            <Repeat className="mr-2 h-4 w-4" />
                            Play Again
                        </Link>
                    </Button>
                    {quizId && (
                      <Button asChild variant="outline">
                        <Link href={`/history/${quizId}`}>
                            <History className="mr-2 h-4 w-4" />
                            View Full Report
                        </Link>
                      </Button>
                    )}
                </div>
            </div>
            <Card>
              <Accordion type="single" collapsible className="w-full">
                {results.map((attempt, index) => (
                  <AccordionItem value={`item-${index}`} key={index} className={cn(index === results.length - 1 && "border-b-0")}>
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
                      <div className='pl-10'>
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

    