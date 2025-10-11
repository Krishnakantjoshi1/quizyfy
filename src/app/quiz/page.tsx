'use client';

import { useState, useEffect, useCallback, useTransition, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertTriangle, Check, Loader2, Send, ChevronRight, X, Sparkles } from 'lucide-react';
import { SiteHeader } from '@/components/site-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertDialog, AlertDialogAction, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { generateQuizQuestion } from '@/ai/flows/generate-quiz-questions';
import { generateExplanation } from '@/ai/flows/generate-explanation';
import { saveQuizAttempt } from '@/lib/mutations';
import type { QuizQuestion, QuizAttempt, Quiz } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useAuth, useUser, useFirestore } from '@/firebase';
import { initiateAnonymousSignIn } from '@/firebase/non-blocking-login';
import { Timestamp } from 'firebase/firestore';

const TOTAL_QUESTIONS = process.env.NEXT_PUBLIC_TOTAL_QUESTIONS ? parseInt(process.env.NEXT_PUBLIC_TOTAL_QUESTIONS, 10) : 2;

const QuestionSkeleton = () => (
    <Card className="w-full max-w-2xl mx-auto animate-pulse">
      <CardHeader>
        <Skeleton className="h-6 w-1/4" />
        <Skeleton className="h-4 w-1/2" />
      </CardHeader>
      <CardContent className="space-y-4">
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </CardContent>
      <CardFooter>
        <Skeleton className="h-12 w-32" />
      </CardFooter>
    </Card>
  );

function QuizComponent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const topic = searchParams.get('topic');
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [isGeneratingExplanation, setIsGeneratingExplanation] = useState(false);
  const auth = useAuth();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();


  const [quizState, setQuizState] = useState<'loading' | 'active' | 'feedback' | 'finished' | 'error'>('loading');
  const [currentQuestion, setCurrentQuestion] = useState<QuizQuestion | null>(null);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [questionNumber, setQuestionNumber] = useState(1);
  const [score, setScore] = useState(0);
  const [quizHistory, setQuizHistory] = useState<QuizAttempt[]>([]);
  const [askedQuestions, setAskedQuestions] = useState<string[]>([]);
  const [quizId, setQuizId] = useState<string | null>(null);
  const [explanation, setExplanation] = useState<string | null>(null);
  const [isExplanationDialogOpen, setIsExplanationDialogOpen] = useState(false);


  useEffect(() => {
    if (!isUserLoading && !user) {
      initiateAnonymousSignIn(auth);
    }
  }, [user, isUserLoading, auth]);

  const fetchNextQuestion = useCallback(async (history: QuizAttempt[]) => {
    setQuizState('loading');
    setSelectedAnswer(null);

    let performanceSummary = `This is the first question of the quiz. Please provide a medium-difficulty question${topic ? ` on the topic of ${topic}` : ' on a popular topic like science, history, or geography'}.`;

    if (history.length > 0) {
      const lastAttempt = history[history.length - 1];
      performanceSummary = `The user has answered ${history.length} question(s). The last question on topic '${lastAttempt.questionData.topic}' with difficulty '${lastAttempt.questionData.difficulty}' was answered ${lastAttempt.isCorrect ? 'correctly' : 'incorrectly'}. Please generate a new question that adapts to this performance. ${topic ? `The quiz topic is '${topic}'.` : ''}`;
    }

    try {
      const newQuestion = await generateQuizQuestion({
        userPerformance: performanceSummary,
        topic: topic || undefined,
        askedQuestions: askedQuestions,
      });

      if (!newQuestion) {
        throw new Error("Failed to generate a question.");
      }
       if (!newQuestion.options.includes(newQuestion.answer)) {
        const randomIndex = Math.floor(Math.random() * (newQuestion.options.length + 1));
        newQuestion.options.splice(randomIndex, 0, newQuestion.answer);
        if(newQuestion.options.length > 4) {
            newQuestion.options.pop();
        }
    }

      setCurrentQuestion(newQuestion);
      setAskedQuestions(prev => [...prev, newQuestion.question]);
      setQuizState('active');
    } catch (error) {
      console.error(error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to load the next question. Please try again.',
      });
      setQuizState('error');
    }
  }, [toast, askedQuestions, topic]);

  useEffect(() => {
    if(user) {
        fetchNextQuestion(quizHistory);
    }
  }, [user]);

  const handleFinishQuiz = useCallback(async () => {
    if (!user || !firestore) return;
  
    const quizData: Omit<Quiz, 'id' | 'startTime' | 'endTime'> = {
        userId: user.uid,
        score: score,
        totalQuestions: TOTAL_QUESTIONS,
        attempts: quizHistory,
      };
  
    try {
        const savedQuizId = await saveQuizAttempt(firestore, quizData, quizHistory);
        setQuizId(savedQuizId);
        localStorage.setItem('quizResults', JSON.stringify({ attempts: quizHistory, quizId: savedQuizId, score }));
        router.push(`/quiz/results`);
      } catch (error) {
        console.error('Failed to save quiz attempt', error);
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Could not save your quiz results. Please try again.',
        });
      }
  }, [quizHistory, score, user, router, toast, firestore]);

  const handleSubmit = () => {
    if (!selectedAnswer || !currentQuestion) return;

    startTransition(() => {
      const isCorrect = selectedAnswer === currentQuestion.answer;
      if (isCorrect) {
        setScore(prev => prev + 1);
      }

      const newAttempt: QuizAttempt = {
        questionData: currentQuestion,
        userAnswer: selectedAnswer,
        isCorrect,
      };
      setQuizHistory(prev => [...prev, newAttempt]);
      setQuizState('feedback');
    });
  };

  const handleNextQuestion = () => {
    if (questionNumber >= TOTAL_QUESTIONS) {
        setQuizState('finished');
        handleFinishQuiz();
    } else {
      setQuestionNumber(prev => prev + 1);
      fetchNextQuestion(quizHistory);
    }
  };

  const handleExplain = async () => {
    if (!currentQuestion || !selectedAnswer) return;
    setIsGeneratingExplanation(true);
    setExplanation(null);
    try {
        const result = await generateExplanation({
            question: currentQuestion.question,
            answer: currentQuestion.answer,
            userAnswer: selectedAnswer,
            options: currentQuestion.options,
        });
        setExplanation(result.explanation);
        setIsExplanationDialogOpen(true);
    } catch (error) {
        console.error("Error generating explanation:", error);
        toast({
            variant: "destructive",
            title: "Error",
            description: "Could not generate an explanation at this time.",
        });
    } finally {
        setIsGeneratingExplanation(false);
    }
  };

  if (isUserLoading || (quizState === 'loading' && questionNumber === 1)) {
    return (
        <div className="flex flex-col min-h-screen">
          <SiteHeader />
          <main className="flex-1 flex flex-col items-center justify-center p-4 md:p-6 bg-background">
            <QuestionSkeleton />
          </main>
        </div>
    );
  }

  const getOptionClass = (option: string) => {
    if (quizState !== 'feedback') return '';
    const isCorrectAnswer = option === currentQuestion?.answer;
    const isSelectedAnswer = option === selectedAnswer;

    if (isCorrectAnswer) return 'border-accent ring-2 ring-accent';
    if (isSelectedAnswer && !isCorrectAnswer) return 'border-destructive ring-2 ring-destructive';
    return 'border-muted';
  };

  return (
    <div className="flex flex-col min-h-screen">
      <SiteHeader />
      <main className="flex-1 flex flex-col items-center justify-center p-4 md:p-6 bg-background">
        {quizState === 'error' && (
          <Card className="w-full max-w-2xl mx-auto">
            <CardHeader className="items-center text-center">
                <AlertTriangle className="h-12 w-12 text-destructive" />
                <CardTitle>An Error Occurred</CardTitle>
                <CardDescription>We couldn't fetch a new question. Please try again.</CardDescription>
            </CardHeader>
            <CardFooter className="justify-center">
                <Button onClick={() => fetchNextQuestion(quizHistory)}>Try Again</Button>
            </CardFooter>
          </Card>
        )}

        {(quizState === 'loading' && questionNumber > 1) && <QuestionSkeleton />}

        {(quizState === 'active' || quizState === 'feedback') && currentQuestion && (
          <div className="w-full max-w-2xl mx-auto flex flex-col gap-6">
            <div className="space-y-2">
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Question {questionNumber}/{TOTAL_QUESTIONS}</span>
                <span className="font-semibold">Score: {score}</span>
              </div>
              <Progress value={(questionNumber / TOTAL_QUESTIONS) * 100} />
            </div>

            <Card className="w-full max-w-2xl mx-auto animate-in fade-in-50 duration-500">
              <CardHeader>
                <div className="flex justify-between items-center">
                    <CardTitle className="font-headline text-2xl">{topic ? topic : currentQuestion.topic}</CardTitle>
                    <Badge variant="outline">{currentQuestion.difficulty}</Badge>
                </div>
                <CardDescription className="text-lg pt-4">{currentQuestion.question}</CardDescription>
              </CardHeader>
              <CardContent>
                <RadioGroup
                  value={selectedAnswer ?? undefined}
                  onValueChange={setSelectedAnswer}
                  disabled={quizState === 'feedback'}
                  className="space-y-3"
                >
                  {currentQuestion.options.map((option, index) => (
                    <Label
                      key={index}
                      htmlFor={`option-${index}`}
                      className={cn(
                        "flex items-center gap-4 rounded-lg border p-4 cursor-pointer transition-all hover:bg-muted/50",
                        getOptionClass(option)
                      )}
                    >
                      <RadioGroupItem value={option} id={`option-${index}`} />
                      <span>{option}</span>
                      {quizState === 'feedback' && (
                        <>
                          {option === currentQuestion.answer && <Check className="ml-auto h-5 w-5 text-accent" />}
                          {option === selectedAnswer && option !== currentQuestion.answer && <X className="ml-auto h-5 w-5 text-destructive" />}
                        </>
                      )}
                    </Label>
                  ))}
                </RadioGroup>
              </CardContent>
              <CardFooter className="flex justify-between">
                {quizState === 'active' && (
                  <Button size="lg" onClick={handleSubmit} disabled={!selectedAnswer || isPending}>
                    {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                    Submit Answer
                  </Button>
                )}
                {quizState === 'feedback' && (
                    <div className='flex gap-2'>
                        <Button size="lg" onClick={handleNextQuestion} className="bg-primary animate-in fade-in-0 duration-500" disabled={isPending}>
                            {isPending && quizState === 'finished' ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            ) : (
                            questionNumber === TOTAL_QUESTIONS ? 'Finish Quiz' : 'Next Question'
                            )}
                            {!(isPending && quizState === 'finished') && <ChevronRight className="ml-2 h-4 w-4" />}
                        </Button>
                        <Button size="lg" variant="outline" onClick={handleExplain} disabled={isGeneratingExplanation}>
                            {isGeneratingExplanation ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                            Explain Answer
                        </Button>
                    </div>
                )}
              </CardFooter>
            </Card>
          </div>
        )}
      </main>
      <AlertDialog open={isExplanationDialogOpen} onOpenChange={setIsExplanationDialogOpen}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Explanation</AlertDialogTitle>
                    <AlertDialogDescription className="text-foreground whitespace-pre-wrap">
                        {explanation}
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogAction onClick={() => setIsExplanationDialogOpen(false)}>Close</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    </div>
  );
}

export default function QuizPage() {
  return (
    <Suspense fallback={<QuestionSkeleton />}>
      <QuizComponent />
    </Suspense>
  )
}
